import { IsIn, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateTicketDto {
  @IsIn(['PANNE', 'ACCIDENT', 'QUESTION', 'AUTRE'], { message: 'Type de demande inconnu' })
  type: 'PANNE' | 'ACCIDENT' | 'QUESTION' | 'AUTRE';

  @IsString()
  @MinLength(10, { message: 'Décrivez votre problème en 10 caractères au moins' })
  @MaxLength(2000)
  message: string;
}

export class RespondTicketDto {
  @IsString() @IsNotEmpty({ message: 'La réponse est vide' }) @MaxLength(2000)
  reponse: string;
}

export class StatutTicketDto {
  @IsIn(['EN_ATTENTE', 'EN_COURS', 'RESOLU', 'FERME'], { message: 'Statut inconnu' })
  statut: string;
}
