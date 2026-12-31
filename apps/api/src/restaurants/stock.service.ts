import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthUser } from '../common/auth';
import { AlerteService } from '../notifications/alerte.service';
import { PrismaService } from '../prisma/prisma.service';
import { RestaurantsService } from './restaurants.service';
import { ArticleDto, MouvementDto, UpdateArticleDto } from './salle.dto';

const arrondir = (n: number) => Math.round(n * 1000) / 1000;

@Injectable()
export class StockService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly restaurants: RestaurantsService,
    private readonly alerte: AlerteService,
  ) {}

  async articles(actor: AuthUser, id: string) {
    await this.restaurants.trouver(actor, id);
    return this.prisma.articleStock.findMany({ where: { restaurantId: id, actif: true }, orderBy: [{ categorie: 'asc' }, { nom: 'asc' }] });
  }

  async creer(actor: AuthUser, id: string, dto: ArticleDto) {
    await this.restaurants.trouver(actor, id);
    return this.prisma.articleStock.create({ data: { ...this.donnees(dto), restaurantId: id } });
  }

  async modifier(actor: AuthUser, id: string, articleId: string, dto: UpdateArticleDto) {
    await this.trouver(actor, id, articleId);
    return this.prisma.articleStock.update({ where: { id: articleId }, data: this.donnees(dto) });
  }

  /** L'article disparaît de la liste, son historique reste. */
  async retirer(actor: AuthUser, id: string, articleId: string) {
    await this.trouver(actor, id, articleId);
    await this.prisma.articleStock.update({ where: { id: articleId }, data: { actif: false } });
    return { id: articleId };
  }

  async mouvements(actor: AuthUser, id: string) {
    await this.restaurants.trouver(actor, id);
    return this.prisma.mouvementStock.findMany({
      where: { article: { restaurantId: id } }, include: { article: { select: { nom: true, unite: true } } }, orderBy: { createdAt: 'desc' }, take: 100,
    });
  }

  async mouvement(actor: AuthUser, id: string, articleId: string, { motif, quantite, note }: MouvementDto) {
    await this.trouver(actor, id, articleId);
    if (!quantite && motif !== 'INVENTAIRE') throw new BadRequestException('Indiquez une quantité supérieure à zéro');
    const { article, avant } = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "ArticleStock" WHERE "id" = ${articleId} FOR UPDATE`;
      const actuel = await tx.articleStock.findUniqueOrThrow({ where: { id: articleId } });
      const apres = arrondir(motif === 'INVENTAIRE' ? quantite : actuel.quantite + (motif === 'ACHAT' ? quantite : -quantite));
      if (apres < 0) throw new ConflictException(`Il ne reste que ${actuel.quantite} ${actuel.unite} de ${actuel.nom}. Faites un inventaire si le compte est faux.`);
      await tx.mouvementStock.create({
        data: { articleId, motif, note, avant: actuel.quantite, apres, auteur: [actor.prenom, actor.nom].filter(Boolean).join(' ') || null },
      });
      return { avant: actuel.quantite, article: await tx.articleStock.update({ where: { id: articleId }, data: { quantite: apres } }) };
    });
    if (avant > article.seuil && article.quantite <= article.seuil) {
      await this.alerte.restaurant(id, 'Stock bas', `${article.nom} : il reste ${article.quantite} ${article.unite}.`);
    }
    return article;
  }

  private donnees<T extends UpdateArticleDto>({ peremption, ...dto }: T) {
    return { ...dto, ...(peremption !== undefined && { peremption: peremption ? new Date(peremption) : null }) } as any;
  }

  private async trouver(actor: AuthUser, id: string, articleId: string) {
    await this.restaurants.trouver(actor, id);
    if (!(await this.prisma.articleStock.findFirst({ where: { id: articleId, restaurantId: id, actif: true }, select: { id: true } }))) {
      throw new NotFoundException('Article introuvable');
    }
  }
}
