import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { ADMINS, AuthUser, CurrentUser, Roles, STAFF } from '../common/auth';
import { ArticleDto, ModifierReservationTableDto, MouvementDto, ReserverTableDto, TableDto, UpdateArticleDto, UpdateTableDto } from './salle.dto';
import { SalleService } from './salle.service';
import { StockService } from './stock.service';

const LECTURE = [...STAFF, 'GERANT_RESTAURANT'];

/** Tables, réservations et stock d'un restaurant. */
@Roles(...ADMINS, 'GERANT_RESTAURANT')
@Controller('restaurants/:id')
export class SalleController {
  constructor(private readonly salle: SalleService, private readonly stock: StockService) {}

  @Roles(...LECTURE) @Get('tables')
  tables(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.salle.tables(user, id); }

  @Post('tables')
  creerTable(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: TableDto) { return this.salle.creerTable(user, id, dto); }

  @Put('tables/:tableId')
  modifierTable(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('tableId') tableId: string, @Body() dto: UpdateTableDto) {
    return this.salle.modifierTable(user, id, tableId, dto);
  }

  @Delete('tables/:tableId')
  supprimerTable(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('tableId') tableId: string) {
    return this.salle.supprimerTable(user, id, tableId);
  }

  @Roles(...LECTURE) @Get('reservations')
  reservations(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.salle.reservations(user, id); }

  @Post('reservations')
  reserver(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: ReserverTableDto) { return this.salle.reserver(user, id, dto); }

  @Put('reservations/:reservationId')
  modifierReservation(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('reservationId') reservationId: string, @Body() dto: ModifierReservationTableDto) {
    return this.salle.modifierReservation(user, id, reservationId, dto);
  }

  @Roles(...LECTURE) @Get('stock')
  articles(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.stock.articles(user, id); }

  @Roles(...LECTURE) @Get('stock/mouvements')
  mouvements(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.stock.mouvements(user, id); }

  @Post('stock')
  creerArticle(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: ArticleDto) { return this.stock.creer(user, id, dto); }

  @Put('stock/:articleId')
  modifierArticle(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('articleId') articleId: string, @Body() dto: UpdateArticleDto) {
    return this.stock.modifier(user, id, articleId, dto);
  }

  @Delete('stock/:articleId')
  retirerArticle(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('articleId') articleId: string) { return this.stock.retirer(user, id, articleId); }

  @Post('stock/:articleId/mouvements')
  mouvement(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('articleId') articleId: string, @Body() dto: MouvementDto) {
    return this.stock.mouvement(user, id, articleId, dto);
  }
}
