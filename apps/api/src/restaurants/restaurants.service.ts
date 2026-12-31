import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ADMINS, AuthUser, STAFF } from '../common/auth';
import { codeSuivi } from '../common/codes';
import { AlerteService } from '../notifications/alerte.service';
import { PrismaService } from '../prisma/prisma.service';
import { CommandeRepasDto, CreateRestaurantDto, PlatDto, UpdatePlatDto, UpdateRestaurantDto } from './restaurants.dto';

const CLOSES = ['SERVIE', 'ANNULEE'];
export const EN_LIGNE = { visible: true, statut: 'ACTIF' };
const DECALAGE = 3 * 3600_000;

/** Minuit à Madagascar : les numéros de commande repartent de 1 chaque jour. */
export function debutDuJour(maintenant = Date.now()): Date {
  const jour = new Date(maintenant + DECALAGE);
  jour.setUTCHours(0, 0, 0, 0);
  return new Date(jour.getTime() - DECALAGE);
}

@Injectable()
export class RestaurantsService {
  constructor(private readonly prisma: PrismaService, private readonly alerte: AlerteService) {}

  // ----- Restaurants -----
  findAll(actor: AuthUser) {
    return this.prisma.restaurant.findMany({
      where: this.scope(actor), include: { _count: { select: { plats: true, users: true } } }, orderBy: { nom: 'asc' },
    });
  }

  async create(dto: CreateRestaurantDto) {
    if (await this.prisma.restaurant.findUnique({ where: { code: dto.code }, select: { id: true } })) {
      throw new ConflictException('Ce code est déjà utilisé');
    }
    return this.prisma.restaurant.create({ data: dto });
  }

  async update(actor: AuthUser, id: string, dto: UpdateRestaurantDto) {
    await this.trouver(actor, id);
    if (dto.statut && !ADMINS.includes(actor.role)) throw new ForbiddenException("Seule l'équipe ByGagoos peut suspendre un restaurant");
    return this.prisma.restaurant.update({ where: { id }, data: dto });
  }

  async resume(actor: AuthUser, id: string) {
    await this.trouver(actor, id);
    const depuis = debutDuJour();
    const [enCours, servies, caisse] = await Promise.all([
      this.prisma.commandeRepas.count({ where: { restaurantId: id, statut: { notIn: CLOSES } } }),
      this.prisma.commandeRepas.count({ where: { restaurantId: id, statut: 'SERVIE', createdAt: { gte: depuis } } }),
      this.prisma.commandeRepas.groupBy({ by: ['modePaiement'], where: { restaurantId: id, payeLe: { gte: depuis } }, _sum: { total: true } }),
    ]);
    const parMode = caisse.map((c) => ({ mode: c.modePaiement, montant: c._sum.total ?? 0 }));
    return { enCours, servies, encaisse: parMode.reduce((s, c) => s + c.montant, 0), parMode };
  }

  // ----- Carte -----
  async plats(actor: AuthUser, id: string) {
    await this.trouver(actor, id);
    return this.prisma.plat.findMany({ where: { restaurantId: id }, orderBy: [{ categorie: 'asc' }, { nom: 'asc' }] });
  }

  async creerPlat(actor: AuthUser, id: string, dto: PlatDto) {
    await this.trouver(actor, id);
    return this.prisma.plat.create({ data: { ...dto, restaurantId: id } });
  }

  async modifierPlat(actor: AuthUser, id: string, platId: string, dto: UpdatePlatDto) {
    await this.trouverPlat(actor, id, platId);
    return this.prisma.plat.update({ where: { id: platId }, data: dto });
  }

  async supprimerPlat(actor: AuthUser, id: string, platId: string) {
    await this.trouverPlat(actor, id, platId);
    await this.prisma.plat.delete({ where: { id: platId } });
    return { id: platId };
  }

  // ----- Commandes -----
  /** Commandes ouvertes, plus celles du jour. */
  async commandes(actor: AuthUser, id: string) {
    await this.trouver(actor, id);
    return this.prisma.commandeRepas.findMany({
      where: { restaurantId: id, OR: [{ statut: { notIn: CLOSES } }, { createdAt: { gte: debutDuJour() } }] },
      include: { lignes: true }, orderBy: { createdAt: 'asc' }, take: 500,
    });
  }

  async commanderAuComptoir(actor: AuthUser, id: string, dto: CommandeRepasDto) {
    await this.trouver(actor, id);
    return this.commander({ id, statut: 'ACTIF' }, dto, 'EN_PREPARATION');
  }

  async commanderEnLigne(code: string, dto: CommandeRepasDto) {
    const restaurant = await this.prisma.restaurant.findFirst({ where: { code: code.toUpperCase(), ...EN_LIGNE } });
    if (!restaurant) throw new NotFoundException('Restaurant introuvable');
    const commande = await this.commander({ id: restaurant.id, ...EN_LIGNE, ouvert: true }, dto, 'NOUVELLE');
    await this.alerte.restaurant(restaurant.id, 'Nouvelle commande', `N° ${commande.numero}, ${commande.nom} : ${commande.total.toLocaleString('fr-FR')} Ar`);
    return commande;
  }

  async changerStatut(actor: AuthUser, id: string, commandeId: string, statut: string) {
    const commande = await this.trouverCommande(actor, id, commandeId);
    if (CLOSES.includes(commande.statut)) throw new ConflictException('Cette commande est déjà close');
    // Conditions dans l'écriture : le client a pu annuler, ou la caisse encaisser, au même instant.
    const { count } = await this.prisma.commandeRepas.updateMany({
      where: { id: commandeId, statut: commande.statut, ...(statut === 'ANNULEE' && { payeLe: null }) }, data: { statut },
    });
    if (!count) throw new ConflictException(statut === 'ANNULEE' && commande.payeLe
      ? 'Cette commande est payée : remboursez le client et retirez le paiement avant de l\'annuler'
      : 'Cette commande vient de changer. Rechargez la page.');
    return this.lire(commandeId);
  }

  async encaisser(actor: AuthUser, id: string, commandeId: string, mode?: string | null) {
    await this.trouverCommande(actor, id, commandeId);
    const { count } = await this.prisma.commandeRepas.updateMany({
      where: { id: commandeId, ...(mode ? { payeLe: null, statut: { not: 'ANNULEE' } } : {}) },
      data: { payeLe: mode ? new Date() : null, modePaiement: mode ?? null },
    });
    if (!count) throw new ConflictException('Cette commande est déjà payée ou annulée');
    return this.lire(commandeId);
  }

  /** Cartes des restaurants affichés sur le site. */
  enLigne() {
    return this.prisma.restaurant.findMany({
      where: EN_LIGNE,
      select: {
        code: true, nom: true, emplacement: true, horaires: true, telephone: true, description: true, ouvert: true, reservations: true, image: true,
        plats: {
          where: { disponible: true }, select: { id: true, nom: true, categorie: true, description: true, prix: true },
          orderBy: [{ categorie: 'asc' }, { nom: 'asc' }],
        },
      },
      orderBy: { nom: 'asc' },
    });
  }

  private commander(where: Prisma.RestaurantWhereInput, { lignes, heure, ...client }: CommandeRepasDto, statut: string) {
    return this.prisma.$transaction(async (tx) => {
      // Le verrou évite que deux commandes reçoivent le même numéro.
      await tx.$queryRaw`SELECT "id" FROM "Restaurant" WHERE "id" = ${where.id as string} FOR UPDATE`;
      const restaurant = await tx.restaurant.findFirst({ where, include: { plats: { where: { disponible: true } } } });
      if (!restaurant) throw new ConflictException('Le restaurant ne prend pas de commande pour le moment');
      const quantites = new Map<string, number>();
      for (const l of lignes) quantites.set(l.platId, (quantites.get(l.platId) ?? 0) + l.quantite);
      const choix = [...quantites].map(([platId, quantite]) => {
        const plat = restaurant.plats.find((p) => p.id === platId);
        if (!plat) throw new ConflictException("Un des plats choisis n'est plus disponible. Rechargez la carte.");
        return { platId, quantite, nom: plat.nom, prix: plat.prix };
      });
      const dernier = await tx.commandeRepas.aggregate({
        where: { restaurantId: restaurant.id, createdAt: { gte: debutDuJour() } }, _max: { numero: true },
      });
      return tx.commandeRepas.create({
        data: {
          ...client, heure, statut, code: codeSuivi('C'), numero: (dernier._max.numero ?? 0) + 1, restaurantId: restaurant.id,
          total: choix.reduce((s, l) => s + l.prix * l.quantite, 0), lignes: { create: choix },
        },
        include: { lignes: true },
      });
    });
  }

  private lire(id: string) {
    return this.prisma.commandeRepas.findUniqueOrThrow({ where: { id }, include: { lignes: true } });
  }

  async trouver(actor: AuthUser, id: string) {
    const restaurant = await this.prisma.restaurant.findFirst({ where: { AND: [{ id }, this.scope(actor)] } });
    if (!restaurant) throw new NotFoundException('Restaurant introuvable');
    return restaurant;
  }

  private async trouverPlat(actor: AuthUser, id: string, platId: string) {
    await this.trouver(actor, id);
    if (!(await this.prisma.plat.findFirst({ where: { id: platId, restaurantId: id }, select: { id: true } }))) throw new NotFoundException('Plat introuvable');
  }

  private async trouverCommande(actor: AuthUser, id: string, commandeId: string) {
    await this.trouver(actor, id);
    const commande = await this.prisma.commandeRepas.findFirst({ where: { id: commandeId, restaurantId: id } });
    if (!commande) throw new NotFoundException('Commande introuvable');
    return commande;
  }

  private scope(actor: AuthUser): Prisma.RestaurantWhereInput {
    return STAFF.includes(actor.role) ? {} : { id: actor.restaurantId ?? '' };
  }
}
