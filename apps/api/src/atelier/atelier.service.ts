import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuthUser } from '../common/auth';
import { codeSuivi } from '../common/codes';
import { startOfMonth } from '../common/query';
import { USER_BRIEF } from '../common/scope';
import { PrismaService } from '../prisma/prisma.service';
import {
  ClientDto, CommandeAtelierDto, EtapeDto, PaiementDto, RealisationDto, UpdateClientDto, UpdateCommandeAtelierDto, UpdateRealisationDto,
} from './atelier.dto';

const DETAILS = {
  client: { select: { id: true, nom: true, societe: true, telephone: true } },
  articles: true,
  paiements: { orderBy: { date: 'asc' as const } },
  etapes: { orderBy: { createdAt: 'asc' as const }, include: { auteur: { select: USER_BRIEF } } },
} satisfies Prisma.CommandeAtelierInclude;

type Montants = { remise: number; articles: { quantite: number; prixUnitaire: number }[]; paiements: { montant: number }[] };

/** Total après remise, payé et reste à payer. Toujours calculés, jamais stockés. */
export function avecMontants<T extends Montants>(commande: T) {
  const total = Math.max(0, commande.articles.reduce((s, a) => s + a.quantite * a.prixUnitaire, 0) - commande.remise);
  const paye = commande.paiements.reduce((s, p) => s + p.montant, 0);
  return { ...commande, total, paye, reste: Math.max(0, total - paye) };
}

/** Reconnaît le format réel de l'image à ses premiers octets. */
export function typeImage(photo: Buffer): string | null {
  if (photo.length < 12) return null;
  if (photo.subarray(0, 4).toString('latin1') === 'RIFF' && photo.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  if (photo[0] === 0xff && photo[1] === 0xd8 && photo[2] === 0xff) return 'image/jpeg';
  if (photo.subarray(0, 4).toString('latin1') === '\x89PNG') return 'image/png';
  return null;
}

export const REALISATION = {
  id: true, titre: true, categorie: true, description: true, image: true, publiee: true, ordre: true, updatedAt: true,
} satisfies Prisma.RealisationSelect;

@Injectable()
export class AtelierService {
  constructor(private readonly prisma: PrismaService) {}

  async resume() {
    const commandes = (await this.prisma.commandeAtelier.findMany({
      where: { statut: { not: 'ANNULEE' } }, include: { articles: true, paiements: true },
    })).map(avecMontants);
    const maintenant = new Date();
    const fermes = commandes.filter((c) => c.statut !== 'DEVIS');
    const [clients, devisRecus] = await Promise.all([
      this.prisma.clientAtelier.count(),
      this.prisma.messageContact.count({ where: { type: 'DEVIS', statut: 'NOUVEAU' } }),
    ]);
    return {
      clients,
      devisRecus,
      enCours: fermes.filter((c) => c.statut !== 'LIVREE').length,
      enRetard: fermes.filter((c) => c.statut !== 'LIVREE' && c.echeance && c.echeance < maintenant).length,
      encaisseMois: commandes.flatMap((c) => c.paiements).filter((p) => p.date >= startOfMonth()).reduce((s, p) => s + p.montant, 0),
      resteAPayer: fermes.reduce((s, c) => s + c.reste, 0),
    };
  }

  // ----- Clients -----
  clients() {
    return this.prisma.clientAtelier.findMany({ include: { _count: { select: { commandes: true } } }, orderBy: { nom: 'asc' } });
  }

  creerClient(dto: ClientDto) {
    return this.prisma.clientAtelier.create({ data: dto, include: { _count: { select: { commandes: true } } } });
  }

  modifierClient(id: string, dto: UpdateClientDto) {
    return this.prisma.clientAtelier.update({ where: { id }, data: dto, include: { _count: { select: { commandes: true } } } });
  }

  async supprimerClient(id: string) {
    if (await this.prisma.commandeAtelier.count({ where: { clientId: id } })) {
      throw new ConflictException('Ce client a des commandes : il ne peut pas être supprimé');
    }
    await this.prisma.clientAtelier.delete({ where: { id } });
    return { id };
  }

  // ----- Commandes -----
  async commandes() {
    const liste = await this.prisma.commandeAtelier.findMany({ include: DETAILS, orderBy: { createdAt: 'desc' }, take: 500 });
    return liste.map(avecMontants);
  }

  async creerCommande(actor: AuthUser, dto: CommandeAtelierDto) {
    await this.verifierClient(dto.clientId);
    const { articles, echeance, ...commande } = dto;
    return avecMontants(await this.prisma.commandeAtelier.create({
      data: {
        ...commande, code: codeSuivi('A'), echeance: echeance ? new Date(echeance) : null,
        articles: { create: articles }, etapes: { create: { statut: 'DEVIS', auteurId: actor.id } },
      },
      include: DETAILS,
    }));
  }

  async modifierCommande(id: string, dto: UpdateCommandeAtelierDto) {
    const { statut } = await this.trouver(id);
    if (['LIVREE', 'ANNULEE'].includes(statut)) throw new ConflictException('Cette commande est close');
    if (dto.clientId) await this.verifierClient(dto.clientId);
    const { articles, echeance, ...commande } = dto;
    return avecMontants(await this.prisma.commandeAtelier.update({
      where: { id },
      data: {
        ...commande,
        ...(echeance !== undefined && { echeance: echeance ? new Date(echeance) : null }),
        ...(articles && { articles: { deleteMany: {}, create: articles } }),
      },
      include: DETAILS,
    }));
  }

  async ajouterEtape(actor: AuthUser, id: string, dto: EtapeDto) {
    await this.trouver(id);
    return avecMontants(await this.prisma.commandeAtelier.update({
      where: { id }, data: { statut: dto.statut, etapes: { create: { ...dto, auteurId: actor.id } } }, include: DETAILS,
    }));
  }

  async ajouterPaiement(id: string, dto: PaiementDto) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "CommandeAtelier" WHERE "id" = ${id} FOR UPDATE`;
      const trouvee = await tx.commandeAtelier.findUnique({ where: { id }, include: { articles: true, paiements: true } });
      if (!trouvee) throw new NotFoundException('Commande introuvable');
      if (trouvee.statut === 'ANNULEE') throw new ConflictException('Cette commande est annulée');
      const { reste } = avecMontants(trouvee);
      if (dto.montant > reste) throw new BadRequestException(`Le montant dépasse le reste à payer (${reste.toLocaleString('fr-FR')} Ar)`);
      return avecMontants(await tx.commandeAtelier.update({ where: { id }, data: { paiements: { create: dto } }, include: DETAILS }));
    });
  }

  // ----- Réalisations présentées sur le site -----
  realisations(publiques = false) {
    return this.prisma.realisation.findMany({
      where: publiques ? { publiee: true } : {}, select: REALISATION, orderBy: [{ ordre: 'asc' }, { createdAt: 'desc' }],
    });
  }

  creerRealisation({ photo, ...dto }: RealisationDto) {
    if (!photo) throw new BadRequestException('Ajoutez une image');
    return this.prisma.realisation.create({ data: { ...dto, photo: this.lirePhoto(photo) }, select: REALISATION });
  }

  modifierRealisation(id: string, { photo, ...dto }: UpdateRealisationDto) {
    return this.prisma.realisation.update({
      where: { id }, data: { ...dto, ...(photo && { photo: this.lirePhoto(photo), image: null }) }, select: REALISATION,
    });
  }

  async supprimerRealisation(id: string) {
    await this.prisma.realisation.delete({ where: { id } });
    return { id };
  }

  async photo(id: string) {
    const trouvee = await this.prisma.realisation.findUnique({ where: { id }, select: { photo: true } });
    const type = trouvee?.photo && typeImage(trouvee.photo);
    if (!type) throw new NotFoundException('Image introuvable');
    return { type, contenu: trouvee.photo };
  }

  private lirePhoto(base64: string): Buffer {
    const photo = Buffer.from(base64.replace(/^data:[^,]*,/, ''), 'base64');
    if (!typeImage(photo)) throw new BadRequestException('Image illisible : utilisez une photo JPEG, PNG ou WebP');
    return photo;
  }

  private async trouver(id: string) {
    const commande = await this.prisma.commandeAtelier.findUnique({ where: { id }, select: { statut: true } });
    if (!commande) throw new NotFoundException('Commande introuvable');
    return commande;
  }

  private async verifierClient(id: string) {
    if (!(await this.prisma.clientAtelier.findUnique({ where: { id }, select: { id: true } }))) throw new BadRequestException('Client introuvable');
  }
}
