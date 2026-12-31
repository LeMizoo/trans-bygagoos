import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { memeTelephone } from '../common/codes';
import { DEMANDES_OUVERTES } from '../demandes/demandes.dto';
import { AlerteService } from '../notifications/alerte.service';
import { ParametresService } from '../parametres/parametres.service';
import { PrismaService } from '../prisma/prisma.service';

const VITRINE = { id: true, code: true, nom: true, ville: true, adresse: true, telephone: true, description: true } as const;
const TRANSPORTEUR = { select: { nom: true, telephone: true } } as const;
const EN_LIGNE = { visible: true, statut: 'ACTIF' };

/** Ce que voit un visiteur sans compte. Aucune donnée personnelle d'un client n'en sort. */
@Injectable()
export class PublicService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly parametres: ParametresService,
    private readonly alerte: AlerteService,
  ) {}

  async transporteurs() {
    const [flottes, coops] = await Promise.all([
      this.prisma.flotte.findMany({
        where: EN_LIGNE, select: { ...VITRINE, _count: { select: { motos: { where: { statut: 'ACTIF' } } } } }, orderBy: { nom: 'asc' },
      }),
      this.prisma.cooperative.findMany({
        where: EN_LIGNE,
        select: { ...VITRINE, _count: { select: { vehicules: { where: { statut: 'ACTIF' } }, departs: { where: this.aVenir() } } } },
        orderBy: { nom: 'asc' },
      }),
    ]);
    return [
      ...flottes.map(({ _count, id, ...f }) => ({ ...f, type: 'FLOTTE', vehicules: _count.motos, departs: 0 })),
      ...coops.map(({ _count, id, ...c }) => ({ ...c, type: 'COOPERATIVE', vehicules: _count.vehicules, departs: _count.departs })),
    ];
  }

  async departs() {
    const departs = await this.prisma.depart.findMany({
      where: { ...this.aVenir(), cooperative: EN_LIGNE },
      select: {
        id: true, villeDepart: true, villeArrivee: true, date: true, prix: true, places: true, note: true, quai: true,
        cooperative: { select: { nom: true, code: true } },
        vehicule: { select: { marque: true, modele: true } },
        reservations: { where: { statut: { not: 'ANNULEE' } }, select: { places: true } },
      },
      orderBy: { date: 'asc' },
      take: 200,
    });
    return departs.map(({ reservations, ...d }) => ({ ...d, prises: reservations.flatMap((r) => r.places) }));
  }

  async tarifs() {
    const { prixBaseKm, prixParKm, tarifLocationJournaliere } = await this.parametres.findAll();
    return { prixBaseKm, prixParKm, tarifLocationJournaliere };
  }

  async suivi(code: string) {
    code = code.trim().toUpperCase();
    if (code.startsWith('D-')) {
      const d = await this.prisma.demande.findUnique({ where: { code }, include: { flotte: TRANSPORTEUR, cooperative: TRANSPORTEUR } });
      if (d) return {
        nature: 'DEMANDE', code, statut: d.statut, type: d.type, depart: d.depart, arrivee: d.arrivee, date: d.dateSouhaitee,
        prix: d.prix, reponse: d.reponse, transporteur: d.flotte ?? d.cooperative, annulable: ['NOUVELLE', 'ACCEPTEE'].includes(d.statut),
      };
    } else if (code.startsWith('R-')) {
      const r = await this.prisma.reservation.findUnique({ where: { code }, include: { depart: { include: { cooperative: TRANSPORTEUR } } } });
      if (r) return {
        nature: 'RESERVATION', code, statut: r.statut, places: r.places, depart: r.depart.villeDepart, arrivee: r.depart.villeArrivee,
        date: r.depart.date, prix: r.depart.prix * r.places.length, transporteur: r.depart.cooperative,
        annulable: r.statut !== 'ANNULEE' && r.depart.date > new Date(),
      };
    } else if (code.startsWith('A-')) {
      const a = await this.prisma.commandeAtelier.findUnique({
        where: { code }, select: { titre: true, statut: true, echeance: true, etapes: { select: { statut: true, createdAt: true }, orderBy: { createdAt: 'asc' } } },
      });
      if (a) return { nature: 'ATELIER', code, statut: a.statut, titre: a.titre, date: a.echeance, etapes: a.etapes, annulable: false };
    } else if (code.startsWith('C-')) {
      const c = await this.prisma.commandeRepas.findUnique({
        where: { code }, include: { restaurant: TRANSPORTEUR, lignes: { select: { nom: true, quantite: true } } },
      });
      if (c) return {
        nature: 'REPAS', code, statut: c.statut, numero: c.numero, mode: c.mode, heure: c.heure, prix: c.total, paye: !!c.payeLe,
        lignes: c.lignes, restaurant: c.restaurant, annulable: c.statut === 'NOUVELLE',
      };
    } else if (code.startsWith('T-')) {
      const t = await this.prisma.reservationTable.findUnique({ where: { code }, include: { restaurant: TRANSPORTEUR } });
      if (t) return {
        nature: 'TABLE', code, statut: t.statut, date: t.date, personnes: t.personnes, restaurant: t.restaurant,
        annulable: ['EN_ATTENTE', 'CONFIRMEE'].includes(t.statut) && t.date > new Date(),
      };
    }
    throw new NotFoundException('Aucun dossier ne correspond à ce code. Vérifiez-le et réessayez.');
  }

  /** Le code ne suffit pas pour annuler : il faut aussi le téléphone donné au départ. */
  async annuler(code: string, telephone: string) {
    code = code.trim().toUpperCase();
    const refus = new ForbiddenException("Ce téléphone n'est pas celui de la demande.");
    if (code.startsWith('D-')) {
      const demande = await this.prisma.demande.findUnique({ where: { code } });
      if (!demande || !memeTelephone(demande.telephone, telephone)) throw refus;
      const { count } = await this.prisma.demande.updateMany({
        where: { code, statut: { in: DEMANDES_OUVERTES.filter((s) => s !== 'EN_COURS') } }, data: { statut: 'ANNULEE' },
      });
      if (!count) throw new BadRequestException('Cette demande ne peut plus être annulée en ligne. Appelez le transporteur.');
      await this.alerte.structure(demande, 'Demande annulée', `${demande.nom} a annulé sa demande ${code}.`);
      if (demande.chauffeurId) await this.alerte.personne(demande.chauffeurId, 'Mission annulée', `La demande ${code} a été annulée par le client.`);
    } else if (code.startsWith('C-')) {
      const commande = await this.prisma.commandeRepas.findUnique({ where: { code } });
      if (!commande?.telephone || !memeTelephone(commande.telephone, telephone)) throw refus;
      const { count } = await this.prisma.commandeRepas.updateMany({ where: { code, statut: 'NOUVELLE', payeLe: null }, data: { statut: 'ANNULEE' } });
      if (!count) throw new BadRequestException('Le restaurant prépare déjà cette commande. Appelez-le pour la modifier.');
      await this.alerte.restaurant(commande.restaurantId, 'Commande annulée', `La commande n° ${commande.numero} a été annulée par le client.`);
    } else if (code.startsWith('T-')) {
      const table = await this.prisma.reservationTable.findUnique({ where: { code } });
      if (!table || !memeTelephone(table.telephone, telephone)) throw refus;
      const { count } = await this.prisma.reservationTable.updateMany({
        where: { code, statut: { in: ['EN_ATTENTE', 'CONFIRMEE'] }, date: { gt: new Date() } }, data: { statut: 'ANNULEE' },
      });
      if (!count) throw new BadRequestException('Cette réservation ne peut plus être annulée en ligne. Appelez le restaurant.');
      await this.alerte.restaurant(table.restaurantId, 'Table annulée', `${table.nom}, ${table.personnes} pers., a annulé sa réservation.`);
    } else {
      const reservation = await this.prisma.reservation.findUnique({ where: { code }, include: { depart: true } });
      if (!reservation || !memeTelephone(reservation.telephone, telephone)) throw refus;
      if (reservation.depart.date <= new Date()) throw new BadRequestException('Ce départ est passé.');
      const { count } = await this.prisma.reservation.updateMany({ where: { code, statut: { not: 'ANNULEE' } }, data: { statut: 'ANNULEE' } });
      if (!count) throw new BadRequestException('Cette réservation est déjà annulée.');
      await this.alerte.structure(reservation.depart, 'Réservation annulée',
        `${reservation.nom} libère ${reservation.places.length} place(s), ${reservation.depart.villeDepart} → ${reservation.depart.villeArrivee}.`);
    }
    return this.suivi(code);
  }

  private aVenir() {
    return { statut: 'PUBLIE', date: { gt: new Date() } };
  }
}
