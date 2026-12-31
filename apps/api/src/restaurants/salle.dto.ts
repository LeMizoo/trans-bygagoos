import { PartialType } from '@nestjs/mapped-types';
import { IsDateString, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { TELEPHONE } from '../common/codes';
import { Texte, TexteRequis } from '../common/texte';

export class TableDto {
  @TexteRequis() @IsString() @IsNotEmpty({ message: 'Le nom de la table est obligatoire' }) @MaxLength(30)
  nom: string;

  @IsInt({ message: 'Le nombre de places doit être un entier' }) @Min(1) @Max(50)
  places: number;

  @Texte() @IsOptional() @IsString() @MaxLength(50)
  zone?: string;
}

export class UpdateTableDto extends PartialType(TableDto) {
  @IsOptional() @IsIn(['LIBRE', 'OCCUPEE', 'HORS_SERVICE'], { message: 'Statut inconnu' })
  statut?: string;

  @Texte() @IsOptional() @IsString() @MaxLength(100)
  occupant?: string;
}

class ContenuReservation {
  @TexteRequis() @IsString() @IsNotEmpty({ message: 'Le nom est obligatoire' }) @MaxLength(100)
  nom: string;

  @Texte() @Matches(TELEPHONE, { message: 'Numéro de téléphone invalide' })
  telephone: string;

  @IsDateString({}, { message: 'Date invalide' })
  date: string;

  @IsInt({ message: 'Le nombre de personnes doit être un entier' }) @Min(1) @Max(50, { message: 'Pour plus de 50 personnes, appelez le restaurant' })
  personnes: number;

  @Texte() @IsOptional() @IsString() @MaxLength(300)
  note?: string;
}

export class ReserverTableDto extends ContenuReservation {}

export const STATUTS_TABLE = ['CONFIRMEE', 'ARRIVEE', 'ABSENTE', 'ANNULEE'];

export class ModifierReservationTableDto {
  @IsOptional() @IsIn(STATUTS_TABLE, { message: 'Statut inconnu' })
  statut?: string;

  /** null retire la table attribuée. */
  @IsOptional() @IsString()
  tableId?: string | null;
}

export class ArticleDto {
  @TexteRequis() @IsString() @IsNotEmpty({ message: "Le nom de l'article est obligatoire" }) @MaxLength(100)
  nom: string;

  @TexteRequis() @IsString() @IsNotEmpty({ message: "L'unité est obligatoire" }) @MaxLength(20)
  unite: string;

  /** En dessous ou à égalité, l'article est signalé à racheter. */
  @IsNumber({ maxDecimalPlaces: 3 }, { message: "Le seuil d'alerte doit être un nombre" }) @Min(0) @Max(1_000_000)
  seuil: number;

  @Texte() @IsOptional() @IsString() @MaxLength(50)
  categorie?: string;

  @Texte() @IsOptional() @IsString() @MaxLength(100)
  fournisseur?: string;

  @Texte() @IsOptional() @IsDateString({}, { message: 'Date de péremption invalide' })
  peremption?: string;
}

export class UpdateArticleDto extends PartialType(ArticleDto) {}

export class MouvementDto {
  @IsIn(['ACHAT', 'CONSOMMATION', 'PERTE', 'INVENTAIRE'], { message: 'Motif inconnu' })
  motif: string;

  /** Quantité entrée ou sortie ; pour un inventaire, quantité comptée. */
  @IsNumber({ maxDecimalPlaces: 3 }, { message: 'La quantité doit être un nombre' }) @Min(0) @Max(1_000_000)
  quantite: number;

  @Texte() @IsOptional() @IsString() @MaxLength(200)
  note?: string;
}
