import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsDateString, IsEmail, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional,
  IsString, Matches, Max, MaxLength, Min, ValidateNested,
} from 'class-validator';
import { TELEPHONE } from '../common/codes';
import { Texte, TexteRequis } from '../common/texte';

export const STATUTS_ATELIER = ['DEVIS', 'VALIDEE', 'CREATION', 'PRODUCTION', 'PRETE', 'LIVREE', 'ANNULEE'];

export class ClientDto {
  @TexteRequis() @IsString() @IsNotEmpty({ message: 'Le nom est obligatoire' }) @MaxLength(100)
  nom: string;

  @Texte() @IsOptional() @IsString() @MaxLength(100)
  societe?: string;

  @Texte() @IsOptional() @Matches(TELEPHONE, { message: 'Numéro de téléphone invalide' })
  telephone?: string;

  @Texte() @IsOptional() @IsEmail({}, { message: 'Adresse email invalide' })
  email?: string;

  @Texte() @IsOptional() @IsString() @MaxLength(200)
  adresse?: string;

  @Texte() @IsOptional() @IsString() @MaxLength(1000)
  notes?: string;
}

export class UpdateClientDto extends PartialType(ClientDto) {}

export class ArticleDto {
  @TexteRequis() @IsString() @IsNotEmpty({ message: "La désignation de l'article est obligatoire" }) @MaxLength(200)
  designation: string;

  @IsInt({ message: 'La quantité doit être un entier' }) @Min(1) @Max(1_000_000)
  quantite: number;

  @IsNumber({}, { message: 'Le prix doit être un nombre' }) @Min(0) @Max(1_000_000_000)
  prixUnitaire: number;
}

export class CommandeAtelierDto {
  @TexteRequis() @IsString() @IsNotEmpty({ message: 'Choisissez un client' })
  clientId: string;

  @TexteRequis() @IsString() @IsNotEmpty({ message: 'Le titre est obligatoire' }) @MaxLength(150)
  titre: string;

  @Texte() @IsOptional() @IsString() @MaxLength(2000)
  description?: string;

  @IsOptional() @IsIn(['BASSE', 'NORMALE', 'URGENTE'], { message: 'Priorité inconnue' })
  priorite?: string;

  @Texte() @IsOptional() @IsDateString({}, { message: 'Échéance invalide' })
  echeance?: string;

  @IsOptional() @IsNumber({}, { message: 'La remise doit être un nombre' }) @Min(0) @Max(1_000_000_000)
  remise?: number;

  @IsArray() @ArrayMinSize(1, { message: 'Ajoutez au moins un article' }) @ArrayMaxSize(50)
  @ValidateNested({ each: true }) @Type(() => ArticleDto)
  articles: ArticleDto[];
}

export class UpdateCommandeAtelierDto extends PartialType(CommandeAtelierDto) {}

export class EtapeDto {
  @IsIn(STATUTS_ATELIER, { message: 'Étape inconnue' })
  statut: string;

  @Texte() @IsOptional() @IsString() @MaxLength(500)
  commentaire?: string;
}

export class PaiementDto {
  @IsNumber({}, { message: 'Le montant doit être un nombre' }) @Min(1) @Max(1_000_000_000)
  montant: number;

  @IsIn(['ESPECES', 'MVOLA', 'ORANGE_MONEY', 'AIRTEL_MONEY', 'VIREMENT'], { message: 'Mode de paiement inconnu' })
  mode: string;
}

export class RealisationDto {
  @TexteRequis() @IsString() @IsNotEmpty({ message: 'Le titre est obligatoire' }) @MaxLength(100)
  titre: string;

  @Texte() @IsOptional() @IsString() @MaxLength(50)
  categorie?: string;

  @Texte() @IsOptional() @IsString() @MaxLength(500)
  description?: string;

  @IsOptional() @IsBoolean()
  publiee?: boolean;

  /** Image en base64, déjà réduite par le navigateur. */
  @IsOptional() @IsString() @MaxLength(700_000, { message: "L'image est trop lourde" })
  photo?: string;
}

export class UpdateRealisationDto extends PartialType(RealisationDto) {}
