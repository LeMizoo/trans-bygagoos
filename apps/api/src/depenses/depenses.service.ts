import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthUser } from '../common/auth';
import { USER_BRIEF, userScope } from '../common/scope';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDepenseDto, UpdateDepenseDto } from './depenses.dto';

const DETAILS = { user: { select: USER_BRIEF } };

@Injectable()
export class DepensesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(actor: AuthUser) {
    return this.prisma.depense.findMany({ where: { user: userScope(actor) }, include: DETAILS, orderBy: { date: 'desc' } });
  }

  async create(actor: AuthUser, { userId = actor.id, date, ...dto }: CreateDepenseDto) {
    if (userId !== actor.id) {
      const membre = await this.prisma.user.findFirst({ where: { AND: [{ id: userId }, userScope(actor)] }, select: { id: true } });
      if (!membre) throw new BadRequestException('Membre introuvable dans votre structure');
    }
    return this.prisma.depense.create({
      data: { ...dto, userId, date: date ? new Date(date) : new Date() },
      include: DETAILS,
    });
  }

  async update(actor: AuthUser, id: string, { date, ...dto }: UpdateDepenseDto) {
    await this.assertVisible(actor, id);
    return this.prisma.depense.update({ where: { id }, data: { ...dto, ...(date && { date: new Date(date) }) }, include: DETAILS });
  }

  async delete(actor: AuthUser, id: string) {
    await this.assertVisible(actor, id);
    await this.prisma.depense.delete({ where: { id } });
    return { id };
  }

  private async assertVisible(actor: AuthUser, id: string) {
    const depense = await this.prisma.depense.findFirst({ where: { id, user: userScope(actor) }, select: { id: true } });
    if (!depense) throw new NotFoundException('Dépense introuvable');
  }
}
