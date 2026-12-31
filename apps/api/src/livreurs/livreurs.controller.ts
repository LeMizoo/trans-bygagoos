import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { ADMINS, AuthUser, CurrentUser, Roles, STAFF } from '../common/auth';
import { CreateLivreurDto, UpdateLivreurDto } from './livreurs.dto';
import { LivreursService } from './livreurs.service';

@Roles(...STAFF, 'GERANT_COOP')
@Controller('livreurs')
export class LivreursController {
  constructor(private readonly livreursService: LivreursService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.livreursService.findAll(user);
  }

  @Get('disponibles')
  findAvailable(@CurrentUser() user: AuthUser) {
    return this.livreursService.findAll(user, 'ACTIF');
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.livreursService.findOne(user, id);
  }

  @Roles(...ADMINS, 'GERANT_COOP')
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateLivreurDto) {
    return this.livreursService.create(user, dto);
  }

  @Roles(...ADMINS, 'GERANT_COOP')
  @Put(':id')
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateLivreurDto) {
    return this.livreursService.update(user, id, dto);
  }
}
