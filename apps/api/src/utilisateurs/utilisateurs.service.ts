import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from '../auth/auth.service';
import { ADMINS, AuthUser, MOBILES } from '../common/auth';
import { USER_WITH_ORG } from '../common/scope';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUtilisateurDto, UpdateUtilisateurDto } from './utilisateurs.dto';

@Injectable()
export class UtilisateursService {
  constructor(private readonly prisma: PrismaService, private readonly auth: AuthService) {}

  findAll() {
    return this.prisma.user.findMany({ select: USER_WITH_ORG, orderBy: { createdAt: 'desc' } });
  }

  async create(actor: AuthUser, dto: CreateUtilisateurDto) {
    this.assertPeutGerer(actor, dto.role);
    const mobile = MOBILES.includes(dto.role);
    if (!mobile && (!dto.email || !dto.password)) {
      throw new BadRequestException("L'email et le mot de passe sont obligatoires pour ce rôle");
    }
    const user = await this.prisma.user.create({ data: await this.toData(dto), select: USER_WITH_ORG });
    if (!mobile) return user;
    const { codeAcces, pin } = await this.auth.generateAccessCodes(actor, user.id);
    return { ...user, codeAcces, pin };
  }

  async update(actor: AuthUser, id: string, dto: UpdateUtilisateurDto) {
    const cible = await this.findOrFail(id);
    this.assertPeutGerer(actor, cible.role);
    if (dto.role) this.assertPeutGerer(actor, dto.role);
    if (id === actor.id && ((dto.role && dto.role !== cible.role) || (dto.statut && dto.statut !== 'ACTIF'))) {
      throw new ForbiddenException('Vous ne pouvez pas modifier votre propre rôle ni désactiver votre compte');
    }
    return this.prisma.user.update({ where: { id }, data: await this.toData(dto), select: USER_WITH_ORG });
  }

  async delete(actor: AuthUser, id: string) {
    if (id === actor.id) throw new ForbiddenException('Vous ne pouvez pas supprimer votre propre compte');
    const cible = await this.findOrFail(id);
    this.assertPeutGerer(actor, cible.role);
    await this.prisma.user.delete({ where: { id } });
    return { id };
  }

  /** Seul un super administrateur gère les comptes d'administration. */
  private assertPeutGerer(actor: AuthUser, role: string) {
    if (ADMINS.includes(role) && actor.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException("Seul un super administrateur peut gérer les comptes d'administration");
    }
  }

  private async findOrFail(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: { id: true, role: true } });
    if (!user) throw new NotFoundException('Utilisateur introuvable');
    return user;
  }

  private async toData<T extends UpdateUtilisateurDto>(dto: T) {
    const { password, email, ...rest } = dto;
    return {
      ...rest,
      ...(email && { email: email.toLowerCase() }),
      ...(password && { password: await bcrypt.hash(password, 10) }),
    } as Omit<T, 'password'> & { password?: string };
  }
}
