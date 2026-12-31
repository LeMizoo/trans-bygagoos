import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Matches,
  Max, MaxLength, Min, ValidateNested,
} from 'class-validator';
import { TELEPHONE } from '../common/codes';
import { Texte, TexteRequis } from '../common/texte';

// Un « facultatif » hérité ne s'enlève pas : les champs obligatoires restent hors des classes communes.
class FicheRestaurant {
  @Texte() @IsOptional() @IsString() @MaxLength(150)
  emplacement?: string;

  @Texte() @IsOptional() @IsString() @MaxLength(150)
  horaires?: string;

  @Texte() @IsOptional() @Matches(TELEPHONE, { message: 'Numéro de téléphone invalide' })
  telephone?: string;

  @Texte() @IsOptional() @IsString() @MaxLength(600)
  description?: string;

  @IsOptional() @IsBoolean()
  visible?: boolean;

  /** Accepte les commandes du site en ce moment. */
  @IsOptional() @IsBoolean()
  ouvert?: boolean;

  /** Accepte les demandes de table depuis le site. */
  @IsOptional() @IsBoolean()
  reservations?: boolean;

  @IsOptional() @IsIn(['ACTIF', 'INACTIF'], { message: 'Statut inconnu' })
  statut?: string;
}

export class UpdateRestaurantDto extends FicheRestaurant {
  @IsOptional() @TexteRequis() @IsString() @IsNotEmpty({ message: 'Le nom est obligatoire' }) @MaxLength(100)
  nom?: string;
}

export class CreateRestaurantDto extends FicheRestaurant {
  @TexteRequis() @IsString() @IsNotEmpty({ message: 'Le nom est obligatoire' }) @MaxLength(100)
  nom: string;

  @TexteRequis() @Matches(/^[A-Z0-9][A-Z0-9-]{1,19}$/, { message: 'Code invalide : 2 à 20 lettres majuscules, chiffres ou tirets' })
  code: string;
}

export class PlatDto {
  @TexteRequis() @IsString() @IsNotEmpty({ message: 'Le nom du plat est obligatoire' }) @MaxLength(100)
  nom: string;

  @Texte() @IsOptional() @IsString() @MaxLength(50)
  categorie?: string;

  @Texte() @IsOptional() @IsString() @MaxLength(300)
  description?: string;

  @IsNumber({}, { message: 'Le prix doit être un nombre' }) @Min(0) @Max(10_000_000)
  prix: number;

  @IsOptional() @IsBoolean()
  disponible?: boolean;
}

export class UpdatePlatDto extends PartialType(PlatDto) {}

export class LigneRepasDto {
  @IsString()
  platId: string;

  @IsInt({ message: 'La quantité doit être un entier' }) @Min(1) @Max(50)
  quantite: number;
}

class ContenuRepas {
  @TexteRequis() @IsString() @IsNotEmpty({ message: 'Le nom est obligatoire' }) @MaxLength(100)
  nom: string;

  @IsIn(['SUR_PLACE', 'A_EMPORTER'], { message: 'Choisissez sur place ou à emporter' })
  mode: string;

  @Texte() @IsOptional() @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'Heure invalide' })
  heure?: string;

  @Texte() @IsOptional() @IsString() @MaxLength(300)
  note?: string;

  @IsArray() @ArrayMinSize(1, { message: 'Choisissez au moins un plat' }) @ArrayMaxSize(30)
  @ValidateNested({ each: true }) @Type(() => LigneRepasDto)
  lignes: LigneRepasDto[];
}

/** Commande prise au comptoir : le téléphone est facultatif. */
export class CommandeRepasDto extends ContenuRepas {
  @Texte() @IsOptional() @Matches(TELEPHONE, { message: 'Numéro de téléphone invalide' })
  telephone?: string;
}

export class CommandeRepasEnLigneDto extends ContenuRepas {
  @Texte() @Matches(TELEPHONE, { message: 'Numéro de téléphone invalide' })
  telephone: string;
}

export const STATUTS_REPAS = ['NOUVELLE', 'EN_PREPARATION', 'PRETE', 'SERVIE', 'ANNULEE'];

export class StatutRepasDto {
  @IsIn(STATUTS_REPAS, { message: 'Statut inconnu' })
  statut: string;
}

export class PaiementRepasDto {
  /** Sans mode, le paiement enregistré est retiré. */
  @IsOptional() @IsIn(['ESPECES', 'MVOLA', 'ORANGE_MONEY', 'AIRTEL_MONEY'], { message: 'Mode de paiement inconnu' })
  mode?: string | null;
}
