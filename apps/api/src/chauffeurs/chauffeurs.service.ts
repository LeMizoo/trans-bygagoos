import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthUser, MOBILES } from '../common/auth';
import { startOfDay, startOfMonth, startOfWeek } from '../common/query';
import { userScope } from '../common/scope';
import { ParametresService } from '../parametres/parametres.service';
import { PrismaService } from '../prisma/prisma.service';

interface Activite { date: Date; prix: number; type?: string }

@Injectable()
export class ChauffeursService {
  constructor(private readonly prisma: PrismaService, private readonly parametres: ParametresService) {}

  async dashboard(actor: AuthUser, id: string) {
    const membre = await this.prisma.user.findFirst({
      where: { AND: [{ id, role: { in: MOBILES } }, userScope(actor)] },
      select: { id: true, role: true },
    });
    if (!membre) throw new NotFoundException('Chauffeur introuvable');

    // La semaine en cours peut avoir commencé le mois dernier.
    const depuis = new Date(Math.min(startOfWeek().getTime(), startOfMonth().getTime()));
    const livreur = membre.role === 'LIVREUR';
    const [activites, params, verse, pointage] = await Promise.all([
      livreur ? this.livraisons(id, depuis) : this.courses(id, depuis),
      this.parametres.findAll(),
      this.prisma.versement.aggregate({ where: { userId: id, statut: 'VALIDE' }, _sum: { montant: true } }),
      this.prisma.pointage.findFirst({ where: { userId: id }, orderBy: { date: 'desc' } }),
    ]);

    const taux = (livreur ? params.commissionCoop : params.commissionFlotte) / 100;
    const resume = (debut: Date) => {
      const periode = activites.filter((a) => a.date >= debut);
      const prix = periode.reduce((s, a) => s + a.prix, 0);
      // La location journalière est exonérée de commission.
      const assiette = periode.filter((a) => a.type !== 'LOCATION_JOURNALIERE').reduce((s, a) => s + a.prix, 0);
      const commission = Math.round(assiette * taux);
      return { count: periode.length, prix, commission, gainNet: prix - commission };
    };

    return {
      enService: pointage?.type === 'ENTREE',
      totalVerse: verse._sum.montant ?? 0,
      aujourdhui: resume(startOfDay()),
      semaine: resume(startOfWeek()),
      mois: resume(startOfMonth()),
    };
  }

  private async courses(userId: string, depuis: Date): Promise<Activite[]> {
    const courses = await this.prisma.course.findMany({
      where: { userId, dateCourse: { gte: depuis }, statut: { notIn: ['ANNULEE', 'ANNULE'] } },
      select: { dateCourse: true, prix: true, type: true },
    });
    return courses.map((c) => ({ date: c.dateCourse, prix: c.prix, type: c.type }));
  }

  private async livraisons(userId: string, depuis: Date): Promise<Activite[]> {
    const commandes = await this.prisma.commande.findMany({
      where: { userId, createdAt: { gte: depuis }, statut: 'LIVREE' },
      select: { createdAt: true, prix: true },
    });
    return commandes.map((c) => ({ date: c.createdAt, prix: c.prix }));
  }
}
