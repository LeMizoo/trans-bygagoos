import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { ADMINS, AuthUser, CurrentUser, Roles, STAFF } from '../common/auth';
import { CreateUtilisateurDto, UpdateUtilisateurDto } from './utilisateurs.dto';
import { UtilisateursService } from './utilisateurs.service';

@Roles(...ADMINS)
@Controller('utilisateurs')
export class UtilisateursController {
  constructor(private readonly service: UtilisateursService) {}

  @Roles(...STAFF)
  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateUtilisateurDto) {
    return this.service.create(user, dto);
  }

  @Put(':id')
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateUtilisateurDto) {
    return this.service.update(user, id, dto);
  }

  @Delete(':id')
  delete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.delete(user, id);
  }
}
