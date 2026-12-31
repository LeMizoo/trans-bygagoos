import { Body, Controller, Delete, Get, Module, Param, Post, Put } from '@nestjs/common';
import { ADMINS, AuthUser, CurrentUser, Roles, STAFF } from '../common/auth';
import {
  CommandeRepasDto, CreateRestaurantDto, PaiementRepasDto, PlatDto, StatutRepasDto, UpdatePlatDto, UpdateRestaurantDto,
} from './restaurants.dto';
import { RestaurantsService } from './restaurants.service';
import { SalleController } from './salle.controller';
import { SalleService } from './salle.service';
import { StockService } from './stock.service';

const LECTURE = [...STAFF, 'GERANT_RESTAURANT'];

@Roles(...ADMINS, 'GERANT_RESTAURANT')
@Controller('restaurants')
export class RestaurantsController {
  constructor(private readonly restaurants: RestaurantsService) {}

  @Roles(...LECTURE) @Get()
  findAll(@CurrentUser() user: AuthUser) { return this.restaurants.findAll(user); }

  @Roles(...ADMINS) @Post()
  create(@Body() dto: CreateRestaurantDto) { return this.restaurants.create(dto); }

  @Put(':id')
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateRestaurantDto) { return this.restaurants.update(user, id, dto); }

  @Roles(...LECTURE) @Get(':id/resume')
  resume(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.restaurants.resume(user, id); }

  @Roles(...LECTURE) @Get(':id/plats')
  plats(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.restaurants.plats(user, id); }

  @Post(':id/plats')
  creerPlat(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: PlatDto) { return this.restaurants.creerPlat(user, id, dto); }

  @Put(':id/plats/:platId')
  modifierPlat(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('platId') platId: string, @Body() dto: UpdatePlatDto) {
    return this.restaurants.modifierPlat(user, id, platId, dto);
  }

  @Delete(':id/plats/:platId')
  supprimerPlat(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('platId') platId: string) {
    return this.restaurants.supprimerPlat(user, id, platId);
  }

  @Roles(...LECTURE) @Get(':id/commandes')
  commandes(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.restaurants.commandes(user, id); }

  @Post(':id/commandes')
  commander(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: CommandeRepasDto) {
    return this.restaurants.commanderAuComptoir(user, id, dto);
  }

  @Put(':id/commandes/:commandeId')
  statut(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('commandeId') commandeId: string, @Body() dto: StatutRepasDto) {
    return this.restaurants.changerStatut(user, id, commandeId, dto.statut);
  }

  @Put(':id/commandes/:commandeId/paiement')
  encaisser(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('commandeId') commandeId: string, @Body() dto: PaiementRepasDto) {
    return this.restaurants.encaisser(user, id, commandeId, dto.mode);
  }
}

@Module({
  controllers: [RestaurantsController, SalleController],
  providers: [RestaurantsService, SalleService, StockService],
  exports: [RestaurantsService, SalleService],
})
export class RestaurantsModule {}
