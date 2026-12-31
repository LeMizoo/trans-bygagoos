import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';

export class CreateLivreurDto {
  @IsString() @IsNotEmpty({ message: 'Le nom est obligatoire' }) @MaxLength(100)
  nom: string;

  @IsOptional() @IsString() @MaxLength(100)
  prenom?: string;

  @IsOptional() @IsEmail({}, { message: 'Adresse email invalide' })
  email?: string;

  @IsOptional() @IsIn(['ACTIF', 'INACTIF'])
  statut?: string;

  /** Ignoré pour un gérant : ses livreurs rejoignent toujours sa propre coopérative. */
  @IsOptional() @IsString()
  cooperativeId?: string;
}

export class UpdateLivreurDto extends PartialType(CreateLivreurDto) {}
