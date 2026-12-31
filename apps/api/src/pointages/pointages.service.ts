import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { AuthUser, MOBILES } from '../common/auth';
import { startOfDay } from '../common/query';
import { USER_BRIEF, userScope } from '../common/scope';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PointagesService {
  constructor(private prisma: PrismaService) {}

  async findAll(actor: AuthUser, userId?: string, startDate?: Date, endDate?: Date) {
    return this.prisma.pointage.findMany({
      where: { user: userScope(actor), ...(userId && { userId }), date: { gte: startDate, lte: endDate } },
      include: { user: { select: USER_BRIEF } },
      orderBy: { date: 'desc' },
    });
  }

  async findToday(actor: AuthUser) {
    return this.findAll(actor, undefined, startOfDay());
  }

  async pointer(userId: string, type: 'ENTREE' | 'SORTIE', localisation?: string) {
    const dernierPointage = await this.prisma.pointage.findFirst({
      where: { userId },
      orderBy: { date: 'desc' },
    });

    if (dernierPointage && dernierPointage.type === type) {
      throw new BadRequestException(
        `Votre ${type === 'ENTREE' ? 'entrée' : 'sortie'} est déjà enregistrée ` +
        `(${dernierPointage.date.toLocaleString('fr-FR', { timeZone: 'Indian/Antananarivo' })}).`
      );
    }

    if (type === 'SORTIE' && !dernierPointage) {
      throw new BadRequestException('Pointez d\'abord votre entrée.');
    }

    const pointage = await this.prisma.pointage.create({
      data: {
        type,
        date: new Date(),
        localisation: localisation || null,
        userId,
      },
      include: {
        user: { select: { id: true, nom: true, prenom: true, codeAcces: true } }
      }
    });

    await this.prisma.log.create({
      data: {
        action: `POINTAGE_${type}`,
        details: `${type} - ${pointage.user.nom} ${pointage.user.prenom}${localisation ? ` (${localisation})` : ''}`,
        userId,
      }
    });

    return pointage;
  }

  async getStats(actor: AuthUser, userId: string, startDate?: Date, endDate?: Date) {
    const where = { userId, user: userScope(actor), date: { gte: startDate, lte: endDate } };

    const pointages = await this.prisma.pointage.findMany({
      where,
      orderBy: { date: 'asc' },
    });

    let totalMinutes = 0;
    let entree: Date | null = null;

    for (const pointage of pointages) {
      if (pointage.type === 'ENTREE') {
        entree = pointage.date;
      } else if (pointage.type === 'SORTIE' && entree) {
        totalMinutes += (pointage.date.getTime() - entree.getTime()) / 60000;
        entree = null;
      }
    }

    if (entree) {
      totalMinutes += (new Date().getTime() - entree.getTime()) / 60000;
    }

    const heures = Math.floor(totalMinutes / 60);
    const minutes = Math.floor(totalMinutes % 60);

    return {
      totalPointages: pointages.length,
      entrees: pointages.filter(p => p.type === 'ENTREE').length,
      sorties: pointages.filter(p => p.type === 'SORTIE').length,
      heuresTravaillees: `${heures}h${minutes}min`,
      estPresent: pointages.length > 0 && pointages[pointages.length - 1]?.type === 'ENTREE',
      dernierPointage: pointages.length > 0 ? pointages[pointages.length - 1] : null,
    };
  }

  async getPresenceToday(actor: AuthUser) {
    const today = startOfDay();
    const effectif = await this.prisma.user.count({
      where: { AND: [userScope(actor), { role: { in: MOBILES }, statut: 'ACTIF' }] },
    });

    const pointages = await this.prisma.pointage.findMany({
      where: { user: userScope(actor), date: { gte: today } },
      include: {
        user: {
          select: {
            id: true, nom: true, prenom: true, codeAcces: true, role: true,
            flotte: { select: { nom: true } },
            cooperative: { select: { nom: true } },
          }
        }
      },
      orderBy: { date: 'desc' },
    });

    const presenceByUser = new Map();
    for (const p of pointages) {
      if (!presenceByUser.has(p.userId)) {
        presenceByUser.set(p.userId, {
          user: p.user,
          dernierType: p.type,
          derniereDate: p.date,
          pointages: [],
        });
      }
      presenceByUser.get(p.userId).pointages.push(p);
    }

    const presents = Array.from(presenceByUser.values()).filter((p: any) => p.dernierType === 'ENTREE').length;
    return {
      date: today.toLocaleDateString('fr-CA'),
      presents,
      absents: Math.max(0, effectif - presents),
      details: Array.from(presenceByUser.values()),
    };
  }
}
