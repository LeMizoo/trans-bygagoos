import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { ADMINS, AuthUser, CurrentUser, GERANTS, MOBILES, Roles } from '../common/auth';
import { CreateVersementDto, TraiterVersementDto } from './versements.dto';
import { VersementsService } from './versements.service';

@Controller('versements')
export class VersementsController {
  constructor(private readonly service: VersementsService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.service.findAll(user);
  }

  @Roles(...MOBILES)
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateVersementDto) {
    return this.service.create(user, dto);
  }

  @Roles(...ADMINS, ...GERANTS)
  @Put(':id')
  traiter(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: TraiterVersementDto) {
    return this.service.traiter(user, id, dto);
  }
}
