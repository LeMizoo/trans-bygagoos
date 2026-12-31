import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuthUser } from '../common/auth';
import { codeSuivi } from '../common/codes';
import { AlerteService } from '../notifications/alerte.service';
import { PrismaService } from '../prisma/prisma.service';
import { debutDuJour, EN_LIGNE, RestaurantsService } from './restaurants.service';
import { ModifierReservationTableDto, ReserverTableDto, TableDto, UpdateTableDto } from './salle.dto';

const ATTENDUES = ['EN_ATTENTE', 'CONFIRMEE'];
const MINUTE = 60_000;
const JOUR = 24 * 60 * MINUTE;
/** Une table reste prise deux heures par réservation. */
const DUREE = 120 * MINUTE;

@Injectable()
export class SalleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly restaurants: RestaurantsService,
    private readonly alerte: AlerteService,
  ) {}

  // ----- Tables -----
  async tables(actor: AuthUser, id: string) {
    await this.restaurants.trouver(actor, id);
    return this.prisma.tableRestaurant.findMany({ where: { restaurantId: id }, orderBy: [{ zone: 'asc' }, { nom: 'asc' }] });
  }

  async creerTable(actor: AuthUser, id: string, dto: TableDto) {
    await this.restaurants.trouver(actor, id);
    await this.nomLibre(id, dto.nom);
    return this.prisma.tableRestaurant.create({ data: { ...dto, restaurantId: id } });
  }

  async modifierTable(actor: AuthUser, id: string, tableId: string, { occupant, ...dto }: UpdateTableDto) {
    const table = await this.trouverTable(actor, id, tableId);
    if (dto.nom && dto.nom !== table.nom) await this.nomLibre(id, dto.nom);
    return this.prisma.tableRestaurant.update({
      where: { id: tableId },
      data: {
        ...dto,
        ...(dto.statut === 'OCCUPEE' && { occupant: occupant ?? null, occupeeLe: new Date() }),
        ...(dto.statut && dto.statut !== 'OCCUPEE' && { occupant: null, occupeeLe: null }),
      },
    });
  }

  async supprimerTable(actor: AuthUser, id: string, tableId: string) {
    await this.trouverTable(actor, id, tableId);
    await this.prisma.tableRestaurant.delete({ where: { id: tableId } });
    return { id: tableId };
  }

  // ----- Réservations -----
  /** À partir d'aujourd'hui. */
  async reservations(actor: AuthUser, id: string) {
    await this.restaurants.trouver(actor, id);
    return this.prisma.reservationTable.findMany({
      where: { restaurantId: id, date: { gte: debutDuJour() } },
      include: { table: { select: { id: true, nom: true } } }, orderBy: { date: 'asc' }, take: 500,
    });
  }

  /** Prise par téléphone ou sur place : elle est confirmée d'office. */
  async reserver(actor: AuthUser, id: string, dto: ReserverTableDto) {
    await this.restaurants.trouver(actor, id);
    return this.enregistrer(id, dto, 'CONFIRMEE', 0);
  }

  async reserverEnLigne(code: string, dto: ReserverTableDto) {
    const restaurant = await this.prisma.restaurant.findFirst({ where: { code: code.toUpperCase(), ...EN_LIGNE } });
    if (!restaurant) throw new NotFoundException('Restaurant introuvable');
    if (!restaurant.reservations) throw new ConflictException('Ce restaurant ne prend pas de réservation sur le site');
    const reservation = await this.enregistrer(restaurant.id, dto, 'EN_ATTENTE', 30 * MINUTE);
    const quand = reservation.date.toLocaleString('fr-FR', { timeZone: 'Indian/Antananarivo', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
    await this.alerte.restaurant(restaurant.id, 'Table demandée', `${reservation.nom}, ${reservation.personnes} pers., ${quand}`);
    return reservation;
  }

  async modifierReservation(actor: AuthUser, id: string, reservationId: string, dto: ModifierReservationTableDto) {
    await this.restaurants.trouver(actor, id);
    return this.prisma.$transaction(async (tx) => {
      // Le verrou évite de donner la même table à deux réservations.
      await tx.$queryRaw`SELECT "id" FROM "Restaurant" WHERE "id" = ${id} FOR UPDATE`;
      const reservation = await tx.reservationTable.findFirst({ where: { id: reservationId, restaurantId: id } });
      if (!reservation) throw new NotFoundException('Réservation introuvable');
      if (!ATTENDUES.includes(reservation.statut)) throw new ConflictException('Cette réservation est déjà close. Rechargez la page.');
      if (dto.tableId) await this.verifierTable(tx, id, dto.tableId, reservation);
      const { count } = await tx.reservationTable.updateMany({
        where: { id: reservationId, statut: reservation.statut },
        data: { ...(dto.statut && { statut: dto.statut }), ...(dto.tableId !== undefined && { tableId: dto.tableId || null }) },
      });
      if (!count) throw new ConflictException('Cette réservation vient de changer. Rechargez la page.');
      const suivante = await tx.reservationTable.findUniqueOrThrow({ where: { id: reservationId }, include: { table: { select: { id: true, nom: true } } } });
      if (dto.statut === 'ARRIVEE' && suivante.tableId) {
        const installee = await tx.tableRestaurant.updateMany({
          where: { id: suivante.tableId, statut: 'LIBRE' }, data: { statut: 'OCCUPEE', occupant: suivante.nom, occupeeLe: new Date() },
        });
        if (!installee.count) throw new ConflictException(`La table ${suivante.table.nom} n'est pas libre. Libérez-la ou choisissez-en une autre.`);
      }
      return suivante;
    });
  }

  private async verifierTable(tx: Prisma.TransactionClient, id: string, tableId: string, r: { id: string; date: Date; personnes: number }) {
    const table = await tx.tableRestaurant.findFirst({ where: { id: tableId, restaurantId: id } });
    if (!table) throw new NotFoundException('Table introuvable');
    if (table.statut === 'HORS_SERVICE') throw new ConflictException(`La table ${table.nom} est hors service`);
    if (table.places < r.personnes) throw new ConflictException(`La table ${table.nom} n'a que ${table.places} place(s)`);
    const prise = await tx.reservationTable.findFirst({
      where: {
        tableId, id: { not: r.id }, statut: { in: ATTENDUES },
        date: { gt: new Date(r.date.getTime() - DUREE), lt: new Date(r.date.getTime() + DUREE) },
      },
    });
    if (prise) throw new ConflictException(`La table ${table.nom} est déjà réservée autour de cette heure`);
  }

  private enregistrer(restaurantId: string, { date, ...client }: ReserverTableDto, statut: string, delai: number) {
    const quand = new Date(date);
    if (quand.getTime() < Date.now() + delai) {
      throw new BadRequestException(delai ? 'Réservez au moins 30 minutes à l\'avance, ou appelez le restaurant' : 'Cette heure est déjà passée');
    }
    if (quand.getTime() > Date.now() + 90 * JOUR) throw new BadRequestException('Réservez au plus 90 jours à l\'avance');
    return this.prisma.reservationTable.create({ data: { ...client, date: quand, statut, code: codeSuivi('T'), restaurantId } });
  }

  private async nomLibre(restaurantId: string, nom: string) {
    if (await this.prisma.tableRestaurant.findFirst({ where: { restaurantId, nom }, select: { id: true } })) {
      throw new ConflictException('Une table porte déjà ce nom');
    }
  }

  private async trouverTable(actor: AuthUser, id: string, tableId: string) {
    await this.restaurants.trouver(actor, id);
    const table = await this.prisma.tableRestaurant.findFirst({ where: { id: tableId, restaurantId: id } });
    if (!table) throw new NotFoundException('Table introuvable');
    return table;
  }
}
