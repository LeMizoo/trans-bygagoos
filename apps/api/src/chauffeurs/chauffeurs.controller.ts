import { Controller, Get, Param } from '@nestjs/common';
import { AuthUser, CurrentUser } from '../common/auth';
import { ChauffeursService } from './chauffeurs.service';

@Controller('chauffeurs')
export class ChauffeursController {
  constructor(private readonly service: ChauffeursService) {}

  /** Tableau de bord de l'application mobile, pour un chauffeur comme pour un livreur. */
  @Get(':id/dashboard')
  dashboard(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.dashboard(user, id);
  }
}
