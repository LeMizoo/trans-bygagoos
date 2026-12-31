import { IsDateString, IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { TELEPHONE } from '../common/codes';
import { Texte, TexteRequis } from '../common/texte';

export const TYPES_DEMANDE = ['TAXI', 'COLIS', 'LONGUE_DISTANCE', 'LOCATION'];
export const DEMANDES_OUVERTES = ['NOUVELLE', 'ACCEPTEE', 'EN_COURS'];

export class CreateDemandeDto {
  @IsIn(TYPES_DEMANDE, { message: 'Type de demande inconnu' })
  type: string;

  @TexteRequis() @IsString() @IsNotEmpty({ message: 'Le nom est obligatoire' }) @MaxLength(100)
  nom: string;

  @Texte() @Matches(TELEPHONE, { message: 'Numéro de téléphone invalide' })
  telephone: string;

  @TexteRequis() @IsString() @IsNotEmpty({ message: 'Le lieu de départ est obligatoire' }) @MaxLength(200)
  depart: string;

  @Texte() @IsOptional() @IsString() @MaxLength(200)
  arrivee?: string;

  @Texte() @IsOptional() @IsString() @MaxLength(500)
  details?: string;

  @Texte() @IsOptional() @IsDateString({}, { message: 'Date invalide' })
  dateSouhaitee?: string;

  /** Code du transporteur choisi ; sans choix, l'équipe ByGagoos oriente la demande. */
  @Texte() @IsOptional() @IsString() @MaxLength(20)
  transporteur?: string;
}

export class UpdateDemandeDto {
  @IsOptional() @IsIn(['NOUVELLE', 'ACCEPTEE', 'EN_COURS', 'TERMINEE', 'REFUSEE', 'ANNULEE'], { message: 'Statut inconnu' })
  statut?: string;

  @IsOptional() @IsNumber({}, { message: 'Le prix doit être un nombre' }) @Min(0) @Max(1_000_000_000)
  prix?: number;

  @IsOptional() @IsString() @MaxLength(300)
  reponse?: string;

  @IsOptional() @IsString()
  chauffeurId?: string | null;

  /** Orientation vers un transporteur, par l'équipe ByGagoos. */
  @IsOptional() @IsString() @MaxLength(20)
  transporteur?: string;
}
