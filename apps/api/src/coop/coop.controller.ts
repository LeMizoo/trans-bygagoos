import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ADMINS, AuthUser, CurrentUser, Roles, STAFF } from '../common/auth';
import { CreateStructureDto } from './coop.dto';
import { CoopService } from './coop.service';

@Roles(...STAFF, 'GERANT_COOP')
@Controller('coops')
export class CoopController {
  constructor(private readonly coopService: CoopService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.coopService.findAll(user);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.coopService.findOne(user, id);
  }

  @Roles(...ADMINS)
  @Post()
  create(@Body() dto: CreateStructureDto) {
    return this.coopService.creer(dto);
  }
}
