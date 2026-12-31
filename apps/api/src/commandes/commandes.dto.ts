import { PartialType } from '@nestjs/mapped-types';
import { IsDateString, IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

const STATUTS = ['EN_ATTENTE', 'ASSIGNEE', 'EN_COURS', 'LIVREE', 'ANNULEE'];

export class CreateCommandeDto {
  /** Générée automatiquement si elle n'est pas fournie. */
  @IsOptional() @IsString() @MaxLength(50)
  reference?: string;

  @IsOptional() @IsString() @MaxLength(500)
  description?: string;

  @IsNumber({}, { message: 'Le prix doit être un nombre' }) @Min(0) @Max(1_000_000_000)
  prix: number;

  @IsOptional() @IsIn(STATUTS, { message: 'Statut inconnu' })
  statut?: string;

  @IsString() @IsNotEmpty({ message: 'Le livreur est obligatoire' })
  userId: string;

  @IsOptional() @IsString()
  vehiculeId?: string;

  @IsOptional() @IsDateString()
  dateLivraison?: string;
}

export class UpdateCommandeDto extends PartialType(CreateCommandeDto) {}

export class AssignCommandeDto {
  @IsString() @IsNotEmpty()
  userId: string;
}

export class StatutCommandeDto {
  @IsIn(STATUTS, { message: 'Statut inconnu' })
  statut: string;
}
