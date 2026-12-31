import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthUser, STAFF } from '../common/auth';
import { USER_PUBLIC } from '../common/scope';
import { CreateStructureDto, UpdateStructureDto } from './coop.dto';
import { PrismaService } from '../prisma/prisma.service';

const FLOTTE = {
  users: { select: USER_PUBLIC },
  motos: true,
  _count: { select: { users: true, motos: true } },
};
const COOP = {
  users: { select: USER_PUBLIC },
  vehicules: true,
  _count: { select: { users: true, vehicules: true } },
};

@Injectable()
export class CoopService {
  constructor(private readonly prisma: PrismaService) {}

  findAllFlottes(actor: AuthUser) {
    return this.prisma.flotte.findMany({ where: this.scope(actor, actor.flotteId), include: FLOTTE });
  }

  async findOneFlotte(actor: AuthUser, id: string) {
    const flotte = await this.prisma.flotte.findFirst({
      where: { AND: [{ id }, this.scope(actor, actor.flotteId)] },
      include: FLOTTE,
    });
    if (!flotte) throw new NotFoundException('Flotte introuvable');
    return flotte;
  }

  findAll(actor: AuthUser) {
    return this.prisma.cooperative.findMany({ where: this.scope(actor, actor.cooperativeId), include: COOP });
  }

  async findOne(actor: AuthUser, id: string) {
    const coop = await this.prisma.cooperative.findFirst({
      where: { AND: [{ id }, this.scope(actor, actor.cooperativeId)] },
      include: COOP,
    });
    if (!coop) throw new NotFoundException('Coopérative introuvable');
    return coop;
  }

  creerFlotte(dto: CreateStructureDto) {
    return this.prisma.flotte.create({ data: dto, include: FLOTTE });
  }

  creer(dto: CreateStructureDto) {
    return this.prisma.cooperative.create({ data: dto, include: COOP });
  }

  async modifierFlotte(actor: AuthUser, id: string, dto: UpdateStructureDto) {
    await this.findOneFlotte(actor, id);
    this.verifierStatut(actor, dto);
    return this.prisma.flotte.update({ where: { id }, data: dto, include: FLOTTE });
  }

  async modifier(actor: AuthUser, id: string, dto: UpdateStructureDto) {
    await this.findOne(actor, id);
    this.verifierStatut(actor, dto);
    return this.prisma.cooperative.update({ where: { id }, data: dto, include: COOP });
  }

  private verifierStatut(actor: AuthUser, dto: UpdateStructureDto) {
    if (dto.statut && !STAFF.includes(actor.role)) throw new ForbiddenException("Seule l'équipe ByGagoos active ou suspend une structure");
  }

  private scope(actor: AuthUser, structureId: string | null) {
    return STAFF.includes(actor.role) ? {} : { id: structureId ?? '' };
  }
}
