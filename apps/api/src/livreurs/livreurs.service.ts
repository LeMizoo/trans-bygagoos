import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthService } from '../auth/auth.service';
import { AuthUser } from '../common/auth';
import { userScope, USER_WITH_ORG } from '../common/scope';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLivreurDto, UpdateLivreurDto } from './livreurs.dto';

@Injectable()
export class LivreursService {
  constructor(private readonly prisma: PrismaService, private readonly auth: AuthService) {}

  findAll(actor: AuthUser, statut?: string) {
    return this.prisma.user.findMany({
      where: { AND: [userScope(actor), { role: 'LIVREUR', ...(statut && { statut }) }] },
      select: { ...USER_WITH_ORG, commandes: true },
    });
  }

  async findOne(actor: AuthUser, id: string) {
    const livreur = await this.prisma.user.findFirst({
      where: { AND: [userScope(actor), { id, role: 'LIVREUR' }] },
      select: { ...USER_WITH_ORG, commandes: true },
    });
    if (!livreur) throw new NotFoundException('Livreur introuvable');
    return livreur;
  }

  async create(actor: AuthUser, dto: CreateLivreurDto) {
    const cooperativeId = this.coopDe(actor, dto.cooperativeId);
    if (!cooperativeId) throw new BadRequestException('La coopérative est obligatoire');
    const user = await this.prisma.user.create({
      data: { ...dto, email: dto.email?.toLowerCase(), cooperativeId, role: 'LIVREUR' },
      select: USER_WITH_ORG,
    });
    const { codeAcces, pin } = await this.auth.generateAccessCodes(actor, user.id);
    return { ...user, codeAcces, pin };
  }

  async update(actor: AuthUser, id: string, dto: UpdateLivreurDto) {
    await this.findOne(actor, id);
    return this.prisma.user.update({
      where: { id },
      data: { ...dto, email: dto.email?.toLowerCase(), cooperativeId: this.coopDe(actor, dto.cooperativeId) },
      select: USER_WITH_ORG,
    });
  }

  private coopDe(actor: AuthUser, demandee?: string) {
    return actor.role === 'GERANT_COOP' ? actor.cooperativeId : demandee;
  }
}
