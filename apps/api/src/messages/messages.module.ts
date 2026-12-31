import { Body, Controller, Get, Injectable, Module, NotFoundException, Param, Put } from '@nestjs/common';
import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { ADMINS, AuthUser, CurrentUser, Roles, STAFF } from '../common/auth';
import { TELEPHONE } from '../common/codes';
import { Texte, TexteRequis } from '../common/texte';
import { AlerteService } from '../notifications/alerte.service';
import { PrismaService } from '../prisma/prisma.service';

export class CreateMessageDto {
  @IsIn(['CONTACT', 'DEVIS'], { message: 'Type de message inconnu' })
  type: string;

  @TexteRequis() @IsString() @IsNotEmpty({ message: 'Le nom est obligatoire' }) @MaxLength(100)
  nom: string;

  @Texte() @Matches(TELEPHONE, { message: 'Numéro de téléphone invalide' })
  telephone: string;

  @Texte() @IsOptional() @IsEmail({}, { message: 'Adresse email invalide' }) @MaxLength(150)
  email?: string;

  @TexteRequis() @IsString() @IsNotEmpty({ message: 'Le message est vide' }) @MaxLength(2000)
  message: string;
}

export class StatutMessageDto {
  @IsIn(['NOUVEAU', 'TRAITE'], { message: 'Statut inconnu' })
  statut: string;
}

@Injectable()
export class MessagesService {
  constructor(private readonly prisma: PrismaService, private readonly alerte: AlerteService) {}

  async create(dto: CreateMessageDto) {
    await this.prisma.messageContact.create({ data: dto });
    if (dto.type === 'DEVIS') await this.alerte.atelier('Demande de devis', `${dto.nom} attend une réponse de l'atelier.`);
    else await this.alerte.equipe('Nouveau message', `${dto.nom} a écrit depuis le site.`);
  }

  findAll(actor: AuthUser) {
    return this.prisma.messageContact.findMany({ where: this.scope(actor), orderBy: { createdAt: 'desc' }, take: 300 });
  }

  async update(actor: AuthUser, id: string, statut: string) {
    const { count } = await this.prisma.messageContact.updateMany({ where: { id, ...this.scope(actor) }, data: { statut } });
    if (!count) throw new NotFoundException('Message introuvable');
    return { id, statut };
  }

  /** L'atelier ne voit que les demandes de devis. */
  private scope(actor: AuthUser) {
    return actor.role === 'GERANT_ATELIER' ? { type: 'DEVIS' } : {};
  }
}

@Controller('messages')
export class MessagesController {
  constructor(private readonly messages: MessagesService) {}

  @Roles(...STAFF, 'GERANT_ATELIER')
  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.messages.findAll(user);
  }

  @Roles(...ADMINS, 'GERANT_ATELIER')
  @Put(':id')
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: StatutMessageDto) {
    return this.messages.update(user, id, dto.statut);
  }
}

@Module({ controllers: [MessagesController], providers: [MessagesService], exports: [MessagesService] })
export class MessagesModule {}
