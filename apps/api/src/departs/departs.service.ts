import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuthUser, STAFF } from '../common/auth';
import { codeSuivi, memeTelephone } from '../common/codes';
import { AlerteService } from '../notifications/alerte.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDepartDto, ReserverDto, UpdateDepartDto } from './departs.dto';

const PLACES_PAR_PERSONNE = 5;
const DETAILS = {
  cooperative: { select: { id: true, nom: true, code: true } },
  vehicule: { select: { id: true, immatriculation: true, marque: true, modele: true } },
  reservations: { orderBy: { createdAt: 'asc' as const } },
};

export const horaire = (date: Date) =>
  date.toLocaleString('fr-FR', { timeZone: 'Indian/Antananarivo', dateStyle: 'medium', timeStyle: 'short' });

@Injectable()
export class DepartsService {
  constructor(private readonly prisma: PrismaService, private readonly alerte: AlerteService) {}

  findAll(actor: AuthUser) {
    return this.prisma.depart.findMany({ where: this.scope(actor), include: DETAILS, orderBy: { date: 'desc' }, take: 300 });
  }

  async create(actor: AuthUser, dto: CreateDepartDto) {
    const { cooperativeId: choisie, ...depart } = dto;
    const cooperativeId = STAFF.includes(actor.role) ? choisie : actor.cooperativeId;
    if (!cooperativeId) throw new BadRequestException('Choisissez une coopérative');
    if (new Date(dto.date) <= new Date()) throw new BadRequestException('La date de départ est déjà passée');
    await this.verifierVehicule(cooperativeId, dto.vehiculeId);
    return this.prisma.depart.create({ data: { ...depart, date: new Date(dto.date), cooperativeId }, include: DETAILS });
  }

  async update(actor: AuthUser, id: string, dto: UpdateDepartDto) {
    const depart = await this.findOne(actor, id);
    const { cooperativeId: _, ...changements } = dto;
    await this.verifierVehicule(depart.cooperativeId, dto.vehiculeId);
    return this.prisma.$transaction(async (tx) => {
      await this.verrouiller(tx, id);
      if (dto.places !== undefined && Math.max(0, ...(await this.placesPrises(tx, id))) > dto.places) {
        throw new ConflictException('Des places au-delà de ce nombre sont déjà réservées');
      }
      if (dto.statut === 'ANNULE') {
        await tx.reservation.updateMany({ where: { departId: id }, data: { statut: 'ANNULEE' } });
      }
      return tx.depart.update({
        where: { id },
        data: { ...changements, ...(dto.date && { date: new Date(dto.date) }) },
        include: DETAILS,
      });
    });
  }

  /** Réservation au guichet : immédiatement confirmée. */
  async reserverGuichet(actor: AuthUser, id: string, dto: ReserverDto) {
    await this.findOne(actor, id);
    return this.reserver({ id, statut: { in: ['BROUILLON', 'PUBLIE'] } }, dto, 'CONFIRMEE');
  }

  /** Réservation depuis le site : la coopérative la confirme ensuite. */
  async reserverEnLigne(id: string, dto: ReserverDto) {
    const reservation = await this.reserver(
      { id, statut: 'PUBLIE', date: { gt: new Date() }, cooperative: { visible: true, statut: 'ACTIF' } }, dto, 'EN_ATTENTE',
    );
    const { depart } = reservation;
    await this.alerte.structure({ cooperativeId: depart.cooperativeId }, 'Nouvelle réservation',
      `${dto.nom} : ${dto.places.length} place(s), ${depart.villeDepart} → ${depart.villeArrivee}, ${horaire(depart.date)}`);
    return reservation;
  }

  async changerReservation(actor: AuthUser, id: string, statut: string) {
    const existante = await this.prisma.reservation.findFirst({ where: { id, depart: this.scope(actor) } });
    if (!existante) throw new NotFoundException('Réservation introuvable');
    return this.prisma.$transaction(async (tx) => {
      await this.verrouiller(tx, existante.departId);
      const actuelle = await tx.reservation.findUniqueOrThrow({ where: { id }, include: { depart: true } });
      // Rétablir une réservation annulée : ses places ont pu être vendues entre-temps.
      if (actuelle.statut === 'ANNULEE' && statut !== 'ANNULEE') {
        if (actuelle.depart.statut === 'ANNULE') throw new ConflictException('Ce départ est annulé');
        const prises = await this.placesPrises(tx, actuelle.departId);
        if (actuelle.places.some((p) => prises.includes(p))) throw new ConflictException('Ces places ont été réservées par une autre personne');
      }
      return tx.reservation.update({ where: { id }, data: { statut } });
    });
  }

  private async reserver(where: Prisma.DepartWhereInput, dto: ReserverDto, statut: string) {
    return this.prisma.$transaction(async (tx) => {
      // Le verrou évite que deux personnes obtiennent la même place au même instant.
      await this.verrouiller(tx, where.id as string);
      const depart = await tx.depart.findFirst({ where, include: { reservations: { where: { statut: { not: 'ANNULEE' } } } } });
      if (!depart) throw new NotFoundException("Ce départ n'est plus disponible");
      if (dto.places.some((p) => p > depart.places)) throw new BadRequestException("Cette place n'existe pas dans le véhicule");
      const prises = depart.reservations.flatMap((r) => r.places);
      if (dto.places.some((p) => prises.includes(p))) {
        throw new ConflictException("Une de ces places vient d'être réservée. Choisissez-en une autre.");
      }
      if (statut === 'EN_ATTENTE') {
        const deja = depart.reservations.filter((r) => memeTelephone(r.telephone, dto.telephone)).flatMap((r) => r.places).length;
        if (deja + dto.places.length > PLACES_PAR_PERSONNE) {
          throw new BadRequestException(`${PLACES_PAR_PERSONNE} places au maximum par numéro de téléphone`);
        }
      }
      return tx.reservation.create({
        data: { ...dto, code: codeSuivi('R'), statut, departId: depart.id },
        include: { depart: { include: { cooperative: { select: { nom: true, telephone: true } } } } },
      });
    });
  }

  private verrouiller(tx: Prisma.TransactionClient, id: string) {
    return tx.$queryRaw`SELECT "id" FROM "Depart" WHERE "id" = ${id} FOR UPDATE`;
  }

  private async placesPrises(tx: Prisma.TransactionClient, departId: string) {
    const reservations = await tx.reservation.findMany({ where: { departId, statut: { not: 'ANNULEE' } }, select: { places: true } });
    return reservations.flatMap((r) => r.places);
  }

  private async findOne(actor: AuthUser, id: string) {
    const depart = await this.prisma.depart.findFirst({ where: { AND: [{ id }, this.scope(actor)] } });
    if (!depart) throw new NotFoundException('Départ introuvable');
    return depart;
  }

  private async verifierVehicule(cooperativeId: string, vehiculeId?: string) {
    if (vehiculeId && !(await this.prisma.vehicule.findFirst({ where: { id: vehiculeId, cooperativeId }, select: { id: true } }))) {
      throw new BadRequestException('Véhicule introuvable dans cette coopérative');
    }
  }

  private scope(actor: AuthUser): Prisma.DepartWhereInput {
    return STAFF.includes(actor.role) ? {} : { cooperativeId: actor.cooperativeId ?? '' };
  }
}
