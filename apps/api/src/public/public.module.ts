import { Body, Controller, Get, Header, HttpCode, Ip, Module, Param, Post, Res } from '@nestjs/common';
import { Matches } from 'class-validator';
import type { Response } from 'express';
import { AtelierModule } from '../atelier/atelier.module';
import { AtelierService } from '../atelier/atelier.service';
import { LoginThrottleService } from '../auth/login-throttle.service';
import { Public } from '../common/auth';
import { TELEPHONE } from '../common/codes';
import { Texte } from '../common/texte';
import { CreateDemandeDto } from '../demandes/demandes.dto';
import { DemandesModule } from '../demandes/demandes.module';
import { DemandesService } from '../demandes/demandes.service';
import { ReserverDto } from '../departs/departs.dto';
import { DepartsModule } from '../departs/departs.module';
import { DepartsService } from '../departs/departs.service';
import { CreateMessageDto, MessagesModule, MessagesService } from '../messages/messages.module';
import { ParametresModule } from '../parametres/parametres.module';
import { CommandeRepasEnLigneDto } from '../restaurants/restaurants.dto';
import { RestaurantsModule } from '../restaurants/restaurants.module';
import { RestaurantsService } from '../restaurants/restaurants.service';
import { ReserverTableDto } from '../restaurants/salle.dto';
import { SalleService } from '../restaurants/salle.service';
import { PublicService } from './public.service';

export class AnnulerDto {
  @Texte() @Matches(TELEPHONE, { message: 'Numéro de téléphone invalide' })
  telephone: string;
}

// À Madagascar, beaucoup de téléphones partagent la même adresse : les limites par adresse restent larges.
const ENVOIS = 30;
const CONSULTATIONS = 120;

@Public()
@Controller('public')
export class PublicController {
  constructor(
    private readonly site: PublicService,
    private readonly demandes: DemandesService,
    private readonly departsService: DepartsService,
    private readonly messages: MessagesService,
    private readonly atelier: AtelierService,
    private readonly restaurantsService: RestaurantsService,
    private readonly salle: SalleService,
    private readonly limite: LoginThrottleService,
  ) {}

  @Get('transporteurs')
  transporteurs() { return this.site.transporteurs(); }

  @Get('departs')
  departs() { return this.site.departs(); }

  @Get('tarifs')
  tarifs() { return this.site.tarifs(); }

  @Get('realisations')
  realisations() { return this.atelier.realisations(true); }

  @Get('realisations/:id/photo')
  @Header('Cross-Origin-Resource-Policy', 'cross-origin')
  async photo(@Param('id') id: string, @Res() res: Response) {
    const { type, contenu } = await this.atelier.photo(id);
    res.setHeader('Cache-Control', 'public, max-age=86400').type(type).send(contenu);
  }

  @Post('demandes')
  async demander(@Ip() ip: string, @Body() dto: CreateDemandeDto) {
    this.compter(ip, dto.telephone);
    return { code: (await this.demandes.create(dto)).code };
  }

  @Post('departs/:id/reservations')
  async reserver(@Ip() ip: string, @Param('id') id: string, @Body() dto: ReserverDto) {
    this.compter(ip, dto.telephone);
    const { code, places, depart } = await this.departsService.reserverEnLigne(id, dto);
    return { code, places, transporteur: depart.cooperative };
  }

  @Get('restaurants')
  restaurants() { return this.restaurantsService.enLigne(); }

  @Post('restaurants/:code/commandes')
  async commander(@Ip() ip: string, @Param('code') code: string, @Body() dto: CommandeRepasEnLigneDto) {
    this.compter(ip, dto.telephone);
    const commande = await this.restaurantsService.commanderEnLigne(code, dto);
    return { code: commande.code, numero: commande.numero, total: commande.total };
  }

  @Post('restaurants/:code/reservations')
  async reserverTable(@Ip() ip: string, @Param('code') code: string, @Body() dto: ReserverTableDto) {
    this.compter(ip, dto.telephone);
    return { code: (await this.salle.reserverEnLigne(code, dto)).code };
  }

  @Post('messages')
  async ecrire(@Ip() ip: string, @Body() dto: CreateMessageDto) {
    this.compter(ip, dto.telephone);
    await this.messages.create(dto);
    return { recu: true };
  }

  @Get('suivi/:code')
  suivi(@Ip() ip: string, @Param('code') code: string) {
    this.limite.hit(`suivi:${ip}`, CONSULTATIONS);
    return this.site.suivi(code);
  }

  @HttpCode(200)
  @Post('suivi/:code/annuler')
  annuler(@Ip() ip: string, @Param('code') code: string, @Body() dto: AnnulerDto) {
    this.limite.hit(`suivi:${ip}`, CONSULTATIONS);
    this.limite.hit(`annuler:${code.trim().toUpperCase()}`, 5);
    return this.site.annuler(code, dto.telephone);
  }

  private compter(ip: string, telephone: string) {
    this.limite.hit(`envoi:${ip}`, ENVOIS);
    this.limite.hit(`envoi:${telephone.replace(/\D/g, '').slice(-9)}`, 8);
  }
}

@Module({
  imports: [DemandesModule, DepartsModule, MessagesModule, AtelierModule, ParametresModule, RestaurantsModule],
  controllers: [PublicController],
  // Compteurs propres au site public, séparés de ceux de la connexion.
  providers: [PublicService, LoginThrottleService],
})
export class PublicModule {}
