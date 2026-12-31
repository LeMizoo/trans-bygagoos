import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthUser } from '../common/auth';
import { userScope } from '../common/scope';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AssistanceService {
  constructor(private prisma: PrismaService) {}

  async findAll(actor: AuthUser, params: {
    statut?: string;
    type?: string;
    startDate?: Date;
    endDate?: Date;
  }) {
    const where: any = { user: userScope(actor) };
    if (params.statut) where.statut = params.statut;
    if (params.type) where.type = params.type;
    if (params.startDate && params.endDate) {
      where.createdAt = { gte: params.startDate, lte: params.endDate };
    }

    return this.prisma.assistance.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            role: true,
            codeAcces: true,
            flotte: { select: { nom: true } },
            cooperative: { select: { nom: true } },
          }
        }
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(actor: AuthUser, id: string) {
    const ticket = await this.prisma.assistance.findFirst({
      where: { id, user: userScope(actor) },
      include: {
        user: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            role: true,
            codeAcces: true,
          }
        }
      }
    });
    if (!ticket) throw new NotFoundException('Ticket introuvable');
    return ticket;
  }

  async create(data: {
    type: 'PANNE' | 'ACCIDENT' | 'QUESTION' | 'AUTRE';
    message: string;
    userId: string;
  }) {
    const ticket = await this.prisma.assistance.create({
      data: {
        type: data.type,
        message: data.message,
        statut: 'EN_ATTENTE',
        userId: data.userId,
      },
      include: {
        user: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            codeAcces: true,
          }
        }
      }
    });

    // Créer un log
    await this.prisma.log.create({
      data: {
        action: 'ASSISTANCE_CREATED',
        details: `Ticket ${data.type} - ${data.message.substring(0, 50)}`,
        userId: data.userId,
      }
    });

    return ticket;
  }

  async respond(actor: AuthUser, id: string, reponse: string) {
    await this.findOne(actor, id);

    const updated = await this.prisma.assistance.update({
      where: { id },
      data: {
        reponse,
        statut: 'RESOLU',
      },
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

    // Loguer la réponse
    await this.prisma.log.create({
      data: {
        action: 'ASSISTANCE_TRAITE',
        details: `Ticket #${id} traité`,
        userId: actor.id,
      }
    });

    return updated;
  }

  async updateStatus(actor: AuthUser, id: string, statut: string) {
    await this.findOne(actor, id);

    return this.prisma.assistance.update({
      where: { id },
      data: { statut },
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
  }

  async getStats(actor: AuthUser) {
    const user = userScope(actor);
    const [total, enAttente, enCours, traite, ferme] = await Promise.all([
      this.prisma.assistance.count({ where: { user } }),
      this.prisma.assistance.count({ where: { user, statut: 'EN_ATTENTE' } }),
      this.prisma.assistance.count({ where: { user, statut: 'EN_COURS' } }),
      this.prisma.assistance.count({ where: { user, statut: { in: ['RESOLU', 'TRAITE'] } } }),
      this.prisma.assistance.count({ where: { user, statut: 'FERME' } }),
    ]);

    // Tickets par type
    const types = await this.prisma.assistance.groupBy({
      by: ['type'],
      where: { user },
      _count: true,
    });

    const ticketsByType = {};
    types.forEach(t => {
      ticketsByType[t.type] = t._count;
    });

    return {
      total,
      enAttente,
      enCours,
      traite,
      ferme,
      ticketsByType,
    };
  }

  async getTicketsByUser(userId: string) {
    return this.prisma.assistance.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }
}
