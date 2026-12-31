import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthUser } from '../common/auth';
import { USER_BRIEF, userScope } from '../common/scope';
import { PrismaService } from '../prisma/prisma.service';
import { CreateVersementDto, TraiterVersementDto } from './versements.dto';

const DETAILS = { user: { select: USER_BRIEF } };

@Injectable()
export class VersementsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(actor: AuthUser) {
    return this.prisma.versement.findMany({ where: { user: userScope(actor) }, include: DETAILS, orderBy: { date: 'desc' } });
  }

  create(actor: AuthUser, dto: CreateVersementDto) {
    return this.prisma.versement.create({
      data: { ...dto, mode: dto.mode || 'Espèces', date: new Date(), userId: actor.id },
      include: DETAILS,
    });
  }

  /** Accepte ou refuse un versement, puis prévient la personne concernée. Une décision est définitive. */
  async traiter(actor: AuthUser, id: string, dto: TraiterVersementDto) {
    const versement = await this.prisma.versement.findFirst({ where: { id, user: userScope(actor) } });
    if (!versement) throw new NotFoundException('Versement introuvable');

    return this.prisma.$transaction(async (tx) => {
      // La condition sur le statut évite que deux gérants traitent le même versement en même temps.
      const { count } = await tx.versement.updateMany({
        where: { id, statut: 'EN_ATTENTE' },
        data: { statut: dto.statut, commentaire: dto.commentaire || null },
      });
      if (!count) throw new ConflictException('Ce versement a déjà été traité');

      const accepte = dto.statut === 'VALIDE';
      const montant = `${versement.montant.toLocaleString('fr-FR')} Ar`;
      await tx.notification.create({
        data: {
          userId: versement.userId,
          type: accepte ? 'SUCCESS' : 'WARNING',
          titre: accepte ? 'Versement accepté' : 'Versement refusé',
          message: accepte
            ? `Votre versement de ${montant} a été accepté.`
            : `Votre versement de ${montant} a été refusé.${dto.commentaire ? ` Motif : ${dto.commentaire}` : ''}`,
        },
      });
      await tx.log.create({
        data: { action: `VERSEMENT_${dto.statut}`, details: `Versement de ${montant} (${id})`, userId: actor.id },
      });
      return tx.versement.findUnique({ where: { id }, include: DETAILS });
    });
  }
}
