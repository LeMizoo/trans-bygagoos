import { PartialType } from '@nestjs/mapped-types';
import {
  ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsDateString, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional,
  IsString, Matches, Max, MaxLength, Min,
} from 'class-validator';
import { TELEPHONE } from '../common/codes';
import { Texte, TexteRequis } from '../common/texte';

export class CreateDepartDto {
  @TexteRequis() @IsString() @IsNotEmpty({ message: 'La ville de départ est obligatoire' }) @MaxLength(80)
  villeDepart: string;

  @TexteRequis() @IsString() @IsNotEmpty({ message: "La ville d'arrivée est obligatoire" }) @MaxLength(80)
  villeArrivee: string;

  @IsDateString({}, { message: 'Date de départ invalide' })
  date: string;

  @IsNumber({}, { message: 'Le prix doit être un nombre' }) @Min(0) @Max(10_000_000)
  prix: number;

  @IsInt({ message: 'Le nombre de places doit être un entier' }) @Min(1) @Max(80)
  places: number;

  @IsOptional() @IsIn(['BROUILLON', 'PUBLIE', 'PARTI', 'ANNULE'], { message: 'Statut inconnu' })
  statut?: string;

  @Texte() @IsOptional() @IsString() @MaxLength(300)
  note?: string;

  @Texte() @IsOptional() @IsString() @MaxLength(20)
  quai?: string;

  @Texte() @IsOptional() @IsString()
  vehiculeId?: string;

  /** Réservé à l'équipe ByGagoos : un gérant publie toujours pour sa coopérative. */
  @Texte() @IsOptional() @IsString()
  cooperativeId?: string;
}

export class UpdateDepartDto extends PartialType(CreateDepartDto) {}

export class ReserverDto {
  @TexteRequis() @IsString() @IsNotEmpty({ message: 'Le nom est obligatoire' }) @MaxLength(100)
  nom: string;

  @Texte() @Matches(TELEPHONE, { message: 'Numéro de téléphone invalide' })
  telephone: string;

  @IsArray() @ArrayMinSize(1, { message: 'Choisissez au moins une place' })
  @ArrayMaxSize(5, { message: '5 places au maximum par réservation' })
  @ArrayUnique({ message: 'Une place est choisie deux fois' })
  @IsInt({ each: true }) @Min(1, { each: true })
  places: number[];
}

export class StatutReservationDto {
  @IsIn(['EN_ATTENTE', 'CONFIRMEE', 'ANNULEE'], { message: 'Statut inconnu' })
  statut: string;
}
