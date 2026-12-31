import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuthUser, MOBILES, STAFF } from '../common/auth';
import { codeSuivi } from '../common/codes';
import { USER_BRIEF } from '../common/scope';
import { AlerteService } from '../notifications/alerte.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDemandeDto, DEMANDES_OUVERTES, UpdateDemandeDto } from './demandes.dto';

const NOMS: Record<string, string> = {
  TAXI: 'Course en ville', COLIS: 'Colis', LONGUE_DISTANCE: 'Trajet longue distance', LOCATION: 'Location de véhicule',
};
const DETAILS = {
  flotte: { select: { id: true, nom: true, code: true } },
  cooperative: { select: { id: true, nom: true, code: true } },
  chauffeur: { select: USER_BRIEF },
};

@Injectable()
export class DemandesService {
  constructor(private readonly prisma: PrismaService, private readonly alerte: AlerteService) {}

  findAll(actor: AuthUser) {
    return this.prisma.demande.findMany({ where: this.scope(actor), include: DETAILS, orderBy: { createdAt: 'desc' }, take: 300 });
  }

  async create(dto: CreateDemandeDto) {
    const { transporteur, dateSouhaitee, ...demande } = dto;
    const structure = transporteur ? await this.trouverTransporteur(transporteur, true) : {};
    const creee = await this.prisma.demande.create({
      data: { ...demande, ...structure, code: codeSuivi('D'), ...(dateSouhaitee && { dateSouhaitee: new Date(dateSouhaitee) }) },
    });
    await this.alerte.structure(creee, 'Nouvelle demande', `${NOMS[dto.type]} de ${dto.nom} : ${dto.depart}${dto.arrivee ? ` → ${dto.arrivee}` : ''}`);
    return creee;
  }

  async update(actor: AuthUser, id: string, dto: UpdateDemandeDto) {
    const demande = await this.prisma.demande.findFirst({ where: { AND: [{ id }, this.scope(actor)] } });
    if (!demande) throw new NotFoundException('Demande introuvable');
    if (!DEMANDES_OUVERTES.includes(demande.statut)) throw new ConflictException('Cette demande est déjà close');

    if (MOBILES.includes(actor.role)) {
      // Sur le terrain, on fait avancer sa mission ; le prix et l'affectation restent au gérant.
      const seulementStatut = Object.entries(dto).every(([cle, v]) => cle === 'statut' || v === undefined);
      if (!seulementStatut || !['EN_COURS', 'TERMINEE'].includes(dto.statut ?? '')) {
        throw new ForbiddenException('Seul votre gérant peut effectuer ce changement');
      }
    }

    const { transporteur, ...changements } = dto;
    const data: Prisma.DemandeUncheckedUpdateInput = { ...changements };
    if (transporteur !== undefined) {
      if (!STAFF.includes(actor.role)) throw new ForbiddenException("Seule l'équipe ByGagoos oriente les demandes");
      Object.assign(data, await this.trouverTransporteur(transporteur), { chauffeurId: null });
    }
    const structure = { flotteId: demande.flotteId, cooperativeId: demande.cooperativeId, ...(data as object) } as typeof demande;
    if (dto.chauffeurId) await this.verifierChauffeur(structure, dto.chauffeurId);
    if (dto.chauffeurId && demande.statut === 'NOUVELLE' && !dto.statut) data.statut = 'ACCEPTEE';

    const chauffeurId = data.chauffeurId === undefined ? demande.chauffeurId : (data.chauffeurId as string | null);
    const prix = dto.prix ?? demande.prix;
    const termine = dto.statut === 'TERMINEE';
    if (termine && chauffeurId && !prix) throw new BadRequestException('Le prix doit être fixé avant de terminer');

    const maj = await this.prisma.$transaction(async (tx) => {
      // Condition sur le statut : deux clics simultanés ne créent pas deux recettes.
      const { count } = await tx.demande.updateMany({ where: { id, statut: demande.statut }, data });
      if (!count) throw new ConflictException('Cette demande vient de changer. Rechargez la page.');
      if (termine && chauffeurId && prix) await this.enregistrerRecette(tx, demande, chauffeurId, prix);
      return tx.demande.findUniqueOrThrow({ where: { id }, include: DETAILS });
    });

    const trajet = `${maj.depart}${maj.arrivee ? ` → ${maj.arrivee}` : ''}`;
    if (transporteur !== undefined) await this.alerte.structure(maj, 'Nouvelle demande', `${NOMS[maj.type]} : ${trajet}`);
    if (dto.chauffeurId && dto.chauffeurId !== demande.chauffeurId) {
      await this.alerte.personne(dto.chauffeurId, 'Nouvelle mission', `${NOMS[maj.type]} : ${trajet}`);
    }
    return maj;
  }

  /** Une demande terminée devient une course (chauffeur) ou une commande livrée (livreur) : elle entre dans le bilan. */
  private async enregistrerRecette(tx: Prisma.TransactionClient, demande: { code: string; type: string; depart: string; arrivee: string | null }, userId: string, prix: number) {
    const { role } = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { role: true } });
    if (role === 'LIVREUR') {
      await tx.commande.create({
        data: {
          reference: demande.code, prix, userId, statut: 'LIVREE', dateLivraison: new Date(),
          description: `${NOMS[demande.type]} : ${demande.depart}${demande.arrivee ? ` → ${demande.arrivee}` : ''}`,
        },
      });
    } else {
      await tx.course.create({
        data: {
          userId, prix, type: 'FORFAIT', statut: 'TERMINE', dateCourse: new Date(),
          depart: demande.depart, arrivee: demande.arrivee ?? 'Non précisé',
        },
      });
    }
  }

  private async trouverTransporteur(code: string, public_ = false) {
    const where = { code: code.toUpperCase(), statut: 'ACTIF', ...(public_ && { visible: true }) };
    const flotte = await this.prisma.flotte.findFirst({ where, select: { id: true } });
    if (flotte) return { flotteId: flotte.id, cooperativeId: null };
    const coop = await this.prisma.cooperative.findFirst({ where, select: { id: true } });
    if (coop) return { flotteId: null, cooperativeId: coop.id };
    throw new BadRequestException('Transporteur introuvable');
  }

  private async verifierChauffeur(structure: { flotteId: string | null; cooperativeId: string | null }, id: string) {
    const { flotteId, cooperativeId } = structure;
    const chauffeur = (flotteId || cooperativeId) && (await this.prisma.user.findFirst({
      where: { id, statut: 'ACTIF', role: { in: MOBILES }, ...(flotteId ? { flotteId } : { cooperativeId }) },
      select: { id: true },
    }));
    if (!chauffeur) throw new BadRequestException('Cette personne ne fait pas partie de la structure');
  }

  private scope(actor: AuthUser): Prisma.DemandeWhereInput {
    if (STAFF.includes(actor.role)) return {};
    if (actor.role === 'GERANT_FLOTTE') return { flotteId: actor.flotteId ?? '' };
    if (actor.role === 'GERANT_COOP') return { cooperativeId: actor.cooperativeId ?? '' };
    return { chauffeurId: actor.id };
  }
}
