import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { ADMINS, AuthUser, CurrentUser, GERANTS, Roles } from '../common/auth';
import { CreateDepenseDto, UpdateDepenseDto } from './depenses.dto';
import { DepensesService } from './depenses.service';

@Controller('depenses')
export class DepensesController {
  constructor(private readonly service: DepensesService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.service.findAll(user);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateDepenseDto) {
    return this.service.create(user, dto);
  }

  @Roles(...ADMINS, ...GERANTS)
  @Put(':id')
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateDepenseDto) {
    return this.service.update(user, id, dto);
  }

  @Roles(...ADMINS, ...GERANTS)
  @Delete(':id')
  delete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.delete(user, id);
  }
}
