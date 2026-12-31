import { Global, Injectable, Logger, Module } from '@nestjs/common';
import { ADMINS } from '../common/auth';
import { PrismaService } from '../prisma/prisma.service';

/** Prévient les bonnes personnes d'un événement. Un échec n'annule jamais l'opération d'origine. */
@Injectable()
export class AlerteService {
  private readonly logger = new Logger(AlerteService.name);

  constructor(private readonly prisma: PrismaService) {}

  structure(cible: { flotteId?: string | null; cooperativeId?: string | null }, titre: string, message: string) {
    const where = cible.flotteId
      ? { role: 'GERANT_FLOTTE', flotteId: cible.flotteId }
      : cible.cooperativeId
        ? { role: 'GERANT_COOP', cooperativeId: cible.cooperativeId }
        : { role: { in: ADMINS } };
    return this.envoyer(where, titre, message);
  }

  atelier(titre: string, message: string) {
    return this.envoyer({ role: { in: [...ADMINS, 'GERANT_ATELIER'] } }, titre, message);
  }

  restaurant(restaurantId: string, titre: string, message: string) {
    return this.envoyer({ role: 'GERANT_RESTAURANT', restaurantId }, titre, message);
  }

  equipe(titre: string, message: string) {
    return this.envoyer({ role: { in: ADMINS } }, titre, message);
  }

  personne(id: string, titre: string, message: string) {
    return this.envoyer({ id }, titre, message);
  }

  private async envoyer(where: object, titre: string, message: string) {
    try {
      const users = await this.prisma.user.findMany({ where: { ...where, statut: 'ACTIF' }, select: { id: true } });
      await this.prisma.notification.createMany({
        data: users.map((u) => ({ userId: u.id, titre, message, type: 'INFO' })),
      });
    } catch (error) {
      this.logger.warn(`Notification non envoyée : ${error.message}`);
    }
  }
}

@Global()
@Module({ providers: [AlerteService], exports: [AlerteService] })
export class AlerteModule {}
