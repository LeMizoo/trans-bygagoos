import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { ADMINS, AuthUser, CurrentUser, Roles, STAFF } from '../common/auth';
import { CreateDepartDto, ReserverDto, StatutReservationDto, UpdateDepartDto } from './departs.dto';
import { DepartsService } from './departs.service';

@Roles(...ADMINS, 'GERANT_COOP')
@Controller('departs')
export class DepartsController {
  constructor(private readonly departs: DepartsService) {}

  @Roles(...STAFF, 'GERANT_COOP')
  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.departs.findAll(user);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateDepartDto) {
    return this.departs.create(user, dto);
  }

  @Put('reservations/:id')
  reservation(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: StatutReservationDto) {
    return this.departs.changerReservation(user, id, dto.statut);
  }

  @Put(':id')
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateDepartDto) {
    return this.departs.update(user, id, dto);
  }

  @Post(':id/reservations')
  reserver(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: ReserverDto) {
    return this.departs.reserverGuichet(user, id, dto);
  }
}
