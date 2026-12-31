import {
  BadRequestException, Body, Controller, Delete, Get, Injectable, Module, NotFoundException, Param, Post,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { IsDateString, IsIn, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { ADMINS, AuthUser, CurrentUser, GERANTS, Roles, STAFF } from '../common/auth';
import { Texte } from '../common/texte';
import { PrismaService } from '../prisma/prisma.service';

const TYPES = ['VIDANGE', 'PNEUS', 'FREINS', 'REPARATION', 'ASSURANCE', 'VIGNETTE', 'VISITE_TECHNIQUE', 'AUTRE'];

export class CreateEntretienDto {
  @IsIn(TYPES, { message: "Type d'entretien inconnu" })
  type: string;

  @IsDateString({}, { message: 'Date invalide' })
  date: string;

  @Texte() @IsOptional() @IsDateString({}, { message: 'Échéance invalide' })
  echeance?: string;

  @IsOptional() @IsNumber({}, { message: 'Le coût doit être un nombre' }) @Min(0) @Max(1_000_000_000)
  cout?: number;

  @IsOptional() @IsInt({ message: 'Le kilométrage doit être un entier' }) @Min(0) @Max(5_000_000)
  kilometrage?: number;

  @Texte() @IsOptional() @IsString() @MaxLength(100)
  prestataire?: string;

  @Texte() @IsOptional() @IsString() @MaxLength(500)
  notes?: string;

  @Texte() @IsOptional() @IsString()
  motoId?: string;

  @Texte() @IsOptional() @IsString()
  vehiculeId?: string;
}

const ENGIN = { select: { id: true, immatriculation: true, marque: true, modele: true } };

@Injectable()
export class EntretiensService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(actor: AuthUser) {
    return this.prisma.entretien.findMany({
      where: this.scope(actor), include: { moto: ENGIN, vehicule: ENGIN }, orderBy: { date: 'desc' }, take: 500,
    });
  }

  async create(actor: AuthUser, dto: CreateEntretienDto) {
    const { motoId, vehiculeId } = dto;
    if (!motoId === !vehiculeId) throw new BadRequestException('Choisissez un véhicule');
    const staff = STAFF.includes(actor.role);
    const trouve = motoId
      ? (staff || actor.role === 'GERANT_FLOTTE') &&
        (await this.prisma.moto.findFirst({ where: { id: motoId, ...(!staff && { flotteId: actor.flotteId ?? '' }) } }))
      : (staff || actor.role === 'GERANT_COOP') &&
        (await this.prisma.vehicule.findFirst({ where: { id: vehiculeId, ...(!staff && { cooperativeId: actor.cooperativeId ?? '' }) } }));
    if (!trouve) throw new BadRequestException('Véhicule introuvable dans votre structure');
    return this.prisma.entretien.create({
      data: { ...dto, date: new Date(dto.date), echeance: dto.echeance ? new Date(dto.echeance) : null },
      include: { moto: ENGIN, vehicule: ENGIN },
    });
  }

  async delete(actor: AuthUser, id: string) {
    const { count } = await this.prisma.entretien.deleteMany({ where: { AND: [{ id }, this.scope(actor)] } });
    if (!count) throw new NotFoundException('Entretien introuvable');
    return { id };
  }

  private scope(actor: AuthUser): Prisma.EntretienWhereInput {
    if (STAFF.includes(actor.role)) return {};
    return actor.role === 'GERANT_FLOTTE'
      ? { moto: { flotteId: actor.flotteId ?? '' } }
      : { vehicule: { cooperativeId: actor.cooperativeId ?? '' } };
  }
}

@Roles(...ADMINS, ...GERANTS)
@Controller('entretiens')
export class EntretiensController {
  constructor(private readonly entretiens: EntretiensService) {}

  @Roles(...STAFF, ...GERANTS)
  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.entretiens.findAll(user);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateEntretienDto) {
    return this.entretiens.create(user, dto);
  }

  @Delete(':id')
  delete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.entretiens.delete(user, id);
  }
}

@Module({ controllers: [EntretiensController], providers: [EntretiensService] })
export class EntretiensModule {}
