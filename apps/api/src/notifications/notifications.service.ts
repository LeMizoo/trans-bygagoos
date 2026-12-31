import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthUser } from '../common/auth';
import { userScope } from '../common/scope';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  async findAll(userId?: string, onlyUnread = false) {
    const where: any = {};
    if (userId) where.userId = userId;
    if (onlyUnread) where.lu = false;

    return this.prisma.notification.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            codeAcces: true,
          }
        }
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(actor: AuthUser, id: string) {
    const notification = await this.prisma.notification.findFirst({
      where: { id, user: userScope(actor) },
      include: {
        user: {
          select: {
            id: true,
            nom: true,
            prenom: true,
          }
        }
      }
    });
    if (!notification) throw new NotFoundException('Notification introuvable');
    return notification;
  }

  async getUnreadCount(userId: string) {
    return this.prisma.notification.count({
      where: { userId, lu: false },
    });
  }

  /** N'envoie qu'aux membres visibles par l'expéditeur. */
  async envoyer(actor: AuthUser, data: { titre: string; message: string; type: string }, cible: { ids?: string[]; role?: string }) {
    const destinataires = await this.prisma.user.findMany({
      where: {
        AND: [
          userScope(actor),
          cible.ids ? { id: { in: cible.ids } } : { role: cible.role, statut: 'ACTIF' },
        ],
      },
      select: { id: true },
    });
    if (!destinataires.length) throw new BadRequestException('Aucun destinataire trouvé dans votre structure');

    const { count } = await this.prisma.notification.createMany({
      data: destinataires.map(({ id }) => ({ titre: data.titre, message: data.message, type: data.type, userId: id })),
    });
    return { count, message: `Notification envoyée à ${count} personne${count > 1 ? 's' : ''}` };
  }

  async markAsRead(userId: string, id: string) {
    const { count } = await this.prisma.notification.updateMany({ where: { id, userId }, data: { lu: true } });
    if (!count) throw new NotFoundException('Notification introuvable');
    return { id, lu: true };
  }

  async markAllAsRead(userId: string) {
    const result = await this.prisma.notification.updateMany({
      where: { userId, lu: false },
      data: { lu: true },
    });

    return {
      message: `${result.count} notifications marquées comme lues`,
      count: result.count,
    };
  }

  async deleteOld(daysOld = 30) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await this.prisma.notification.deleteMany({
      where: {
        createdAt: { lt: cutoffDate },
        lu: true, // Ne supprimer que les notifications lues
      },
    });

    return {
      message: `${result.count} notifications supprimées (plus de ${daysOld} jours)`,
      deletedCount: result.count,
    };
  }
}
