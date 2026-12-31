import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { ADMINS, AuthUser, CurrentUser, Roles, STAFF } from '../common/auth';
import { CreateVehiculeDto, UpdateVehiculeDto } from './vehicules.dto';
import { VehiculesService } from './vehicules.service';

@Roles(...STAFF, 'GERANT_COOP')
@Controller('vehicules')
export class VehiculesController {
  constructor(private readonly vehiculesService: VehiculesService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.vehiculesService.findAll(user);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.vehiculesService.findOne(user, id);
  }

  @Roles(...ADMINS, 'GERANT_COOP')
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateVehiculeDto) {
    return this.vehiculesService.create(user, dto);
  }

  @Roles(...ADMINS, 'GERANT_COOP')
  @Put(':id')
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateVehiculeDto) {
    return this.vehiculesService.update(user, id, dto);
  }
}
