import { Body, Controller, Delete, Get, Module, Param, Post, Put } from '@nestjs/common';
import { ADMINS, AuthUser, CurrentUser, Roles, STAFF } from '../common/auth';
import {
  ClientDto, CommandeAtelierDto, EtapeDto, PaiementDto, RealisationDto, UpdateClientDto, UpdateCommandeAtelierDto, UpdateRealisationDto,
} from './atelier.dto';
import { AtelierService } from './atelier.service';

const LECTURE = [...STAFF, 'GERANT_ATELIER'];

@Roles(...ADMINS, 'GERANT_ATELIER')
@Controller('atelier')
export class AtelierController {
  constructor(private readonly atelier: AtelierService) {}

  @Roles(...LECTURE) @Get('resume')
  resume() { return this.atelier.resume(); }

  @Roles(...LECTURE) @Get('clients')
  clients() { return this.atelier.clients(); }

  @Post('clients')
  creerClient(@Body() dto: ClientDto) { return this.atelier.creerClient(dto); }

  @Put('clients/:id')
  modifierClient(@Param('id') id: string, @Body() dto: UpdateClientDto) { return this.atelier.modifierClient(id, dto); }

  @Delete('clients/:id')
  supprimerClient(@Param('id') id: string) { return this.atelier.supprimerClient(id); }

  @Roles(...LECTURE) @Get('commandes')
  commandes() { return this.atelier.commandes(); }

  @Post('commandes')
  creerCommande(@CurrentUser() user: AuthUser, @Body() dto: CommandeAtelierDto) { return this.atelier.creerCommande(user, dto); }

  @Put('commandes/:id')
  modifierCommande(@Param('id') id: string, @Body() dto: UpdateCommandeAtelierDto) { return this.atelier.modifierCommande(id, dto); }

  @Post('commandes/:id/etapes')
  etape(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: EtapeDto) { return this.atelier.ajouterEtape(user, id, dto); }

  @Post('commandes/:id/paiements')
  paiement(@Param('id') id: string, @Body() dto: PaiementDto) { return this.atelier.ajouterPaiement(id, dto); }

  @Roles(...LECTURE) @Get('realisations')
  realisations() { return this.atelier.realisations(); }

  @Post('realisations')
  creerRealisation(@Body() dto: RealisationDto) { return this.atelier.creerRealisation(dto); }

  @Put('realisations/:id')
  modifierRealisation(@Param('id') id: string, @Body() dto: UpdateRealisationDto) { return this.atelier.modifierRealisation(id, dto); }

  @Delete('realisations/:id')
  supprimerRealisation(@Param('id') id: string) { return this.atelier.supprimerRealisation(id); }
}

@Module({ controllers: [AtelierController], providers: [AtelierService], exports: [AtelierService] })
export class AtelierModule {}
