import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuthUser, STAFF } from '../common/auth';
import { PrismaService } from '../prisma/prisma.service';
import { CreateVehiculeDto, UpdateVehiculeDto } from './vehicules.dto';

const DETAILS = { cooperative: true, commandes: true };

@Injectable()
export class VehiculesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(actor: AuthUser) {
    return this.prisma.vehicule.findMany({ where: this.scope(actor), include: DETAILS });
  }

  async findOne(actor: AuthUser, id: string) {
    const vehicule = await this.prisma.vehicule.findFirst({ where: { AND: [{ id }, this.scope(actor)] }, include: DETAILS });
    if (!vehicule) throw new NotFoundException('Véhicule introuvable');
    return vehicule;
  }

  create(actor: AuthUser, dto: CreateVehiculeDto) {
    const cooperativeId = this.coopDe(actor, dto.cooperativeId);
    if (!cooperativeId) throw new BadRequestException('La coopérative est obligatoire');
    return this.prisma.vehicule.create({ data: { ...dto, cooperativeId }, include: { cooperative: true } });
  }

  async update(actor: AuthUser, id: string, dto: UpdateVehiculeDto) {
    await this.findOne(actor, id);
    return this.prisma.vehicule.update({
      where: { id },
      data: { ...dto, cooperativeId: this.coopDe(actor, dto.cooperativeId) },
      include: { cooperative: true },
    });
  }

  private scope(actor: AuthUser): Prisma.VehiculeWhereInput {
    return STAFF.includes(actor.role) ? {} : { cooperativeId: actor.cooperativeId ?? '' };
  }

  private coopDe(actor: AuthUser, demandee?: string) {
    return actor.role === 'GERANT_COOP' ? actor.cooperativeId : demandee;
  }
}
