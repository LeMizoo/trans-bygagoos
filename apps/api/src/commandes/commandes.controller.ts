import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { ADMINS, AuthUser, CurrentUser, Roles, STAFF } from '../common/auth';
import { AssignCommandeDto, CreateCommandeDto, StatutCommandeDto, UpdateCommandeDto } from './commandes.dto';
import { CommandesService } from './commandes.service';

@Roles(...STAFF, 'GERANT_COOP', 'LIVREUR')
@Controller('commandes')
export class CommandesController {
  constructor(private readonly commandesService: CommandesService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.commandesService.findAll(user);
  }

  @Get('livreur/:livreurId')
  findByLivreur(@CurrentUser() user: AuthUser, @Param('livreurId') livreurId: string) {
    return this.commandesService.findAll(user, livreurId);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.commandesService.findOne(user, id);
  }

  @Roles(...ADMINS, 'GERANT_COOP')
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateCommandeDto) {
    return this.commandesService.create(user, dto);
  }

  @Roles(...ADMINS, 'GERANT_COOP')
  @Put(':id')
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateCommandeDto) {
    return this.commandesService.update(user, id, dto);
  }

  @Roles(...ADMINS, 'GERANT_COOP')
  @Put(':id/assign')
  assign(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: AssignCommandeDto) {
    return this.commandesService.update(user, id, { userId: dto.userId });
  }

  @Roles(...ADMINS, 'GERANT_COOP', 'LIVREUR')
  @Put(':id/statut')
  updateStatut(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: StatutCommandeDto) {
    return this.commandesService.update(user, id, { statut: dto.statut });
  }
}
