import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ADMINS, AuthUser, CurrentUser, Roles, STAFF } from '../common/auth';
import { CreateStructureDto } from './coop.dto';
import { CoopService } from './coop.service';

@Roles(...STAFF, 'GERANT_FLOTTE')
@Controller('flottes')
export class FlottesController {
  constructor(private readonly coopService: CoopService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.coopService.findAllFlottes(user);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.coopService.findOneFlotte(user, id);
  }

  @Roles(...ADMINS)
  @Post()
  create(@Body() dto: CreateStructureDto) {
    return this.coopService.creerFlotte(dto);
  }
}
