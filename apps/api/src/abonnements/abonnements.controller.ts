import { Controller, Get, Post, Put, Param, Body, Query } from '@nestjs/common';
import { ADMINS, Roles, STAFF } from '../common/auth';
import { CreateAbonnementDto, UpdateAbonnementDto } from './abonnements.dto';
import { AbonnementsService } from './abonnements.service';

@Roles(...STAFF)
@Controller('abonnements')
export class AbonnementsController {
  constructor(private readonly abonnementsService: AbonnementsService) {}

  @Get()
  findAll(@Query('type') type?: string) {
    if (type) return this.abonnementsService.findByType(type);
    return this.abonnementsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.abonnementsService.findOne(id);
  }

  @Roles(...ADMINS)
  @Post()
  create(@Body() data: CreateAbonnementDto) {
    return this.abonnementsService.create(data);
  }

  @Roles(...ADMINS)
  @Put(':id')
  update(@Param('id') id: string, @Body() data: UpdateAbonnementDto) {
    return this.abonnementsService.update(id, data);
  }
}
