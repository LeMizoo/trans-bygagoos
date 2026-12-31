import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { ADMINS, AuthUser, CurrentUser, GERANTS, MOBILES, Roles, STAFF } from '../common/auth';
import { UpdateDemandeDto } from './demandes.dto';
import { DemandesService } from './demandes.service';

@Controller('demandes')
export class DemandesController {
  constructor(private readonly demandes: DemandesService) {}

  @Roles(...STAFF, ...GERANTS, ...MOBILES)
  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.demandes.findAll(user);
  }

  @Roles(...ADMINS, ...GERANTS, ...MOBILES)
  @Put(':id')
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateDemandeDto) {
    return this.demandes.update(user, id, dto);
  }
}
