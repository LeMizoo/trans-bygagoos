import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { AuthUser } from '../common/auth';
import { USER_BRIEF, userScope } from '../common/scope';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCommandeDto, UpdateCommandeDto } from './commandes.dto';

const DETAILS = { user: { select: USER_BRIEF }, vehicule: true };

@Injectable()
export class CommandesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(actor: AuthUser, livreurId?: string) {
    return this.prisma.commande.findMany({
      where: { user: userScope(actor), ...(livreurId && { userId: livreurId }) },
      include: DETAILS,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(actor: AuthUser, id: string) {
    const commande = await this.prisma.commande.findFirst({ where: { id, user: userScope(actor) }, include: DETAILS });
    if (!commande) throw new NotFoundException('Commande introuvable');
    return commande;
  }

  async create(actor: AuthUser, dto: CreateCommandeDto) {
    await this.verifierAffectation(actor, dto);
    const reference = dto.reference || `CMD-${Date.now().toString(36)}-${randomBytes(2).toString('hex')}`.toUpperCase();
    return this.prisma.commande.create({ data: { ...this.dates(dto), reference } as any, include: DETAILS });
  }

  async update(actor: AuthUser, id: string, dto: UpdateCommandeDto) {
    const commande = await this.findOne(actor, id);
    if (actor.role === 'LIVREUR') {
      // Un livreur fait avancer sa livraison ; il ne peut ni l'annuler ni la rouvrir.
      const permis = ['EN_ATTENTE', 'ASSIGNEE', 'EN_COURS'].includes(commande.statut) && ['EN_COURS', 'LIVREE'].includes(dto.statut ?? '');
      if (!permis) throw new ForbiddenException('Seul votre gérant peut effectuer ce changement');
    }
    await this.verifierAffectation(actor, dto);
    return this.prisma.commande.update({ where: { id }, data: this.dates(dto), include: DETAILS });
  }

  /** Le livreur et le véhicule choisis doivent appartenir à la structure de la personne connectée. */
  private async verifierAffectation(actor: AuthUser, dto: UpdateCommandeDto) {
    if (dto.userId) {
      const livreur = await this.prisma.user.findFirst({
        where: { AND: [userScope(actor), { id: dto.userId, role: 'LIVREUR' }] },
        select: { id: true },
      });
      if (!livreur) throw new BadRequestException('Livreur introuvable dans votre structure');
    }
    if (dto.vehiculeId) {
      const vehicule = await this.prisma.vehicule.findFirst({
        where: { id: dto.vehiculeId, ...(actor.role === 'GERANT_COOP' && { cooperativeId: actor.cooperativeId ?? '' }) },
        select: { id: true },
      });
      if (!vehicule) throw new BadRequestException('Véhicule introuvable dans votre structure');
    }
  }

  private dates(dto: UpdateCommandeDto) {
    return { ...dto, ...(dto.dateLivraison && { dateLivraison: new Date(dto.dateLivraison) }) };
  }
}
