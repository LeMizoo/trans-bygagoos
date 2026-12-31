import { PartialType } from '@nestjs/mapped-types';
import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ROLES } from '../common/auth';

export class CreateUtilisateurDto {
  @IsString()
  @IsNotEmpty({ message: 'Le nom est obligatoire' })
  @MaxLength(100)
  nom: string;

  @IsOptional() @IsString() @MaxLength(100)
  prenom?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Adresse email invalide' })
  email?: string;

  @IsOptional()
  @IsString()
  @MinLength(8, { message: 'Le mot de passe doit contenir au moins 8 caractères' })
  @MaxLength(72)
  password?: string;

  @IsIn(ROLES, { message: 'Rôle inconnu' })
  role: string;

  @IsOptional() @IsIn(['ACTIF', 'INACTIF', 'EN_ATTENTE'], { message: 'Statut inconnu' })
  statut?: string;

  @IsOptional() @IsString()
  flotteId?: string | null;

  @IsOptional() @IsString()
  cooperativeId?: string | null;

  @IsOptional() @IsString()
  restaurantId?: string | null;
}

export class UpdateUtilisateurDto extends PartialType(CreateUtilisateurDto) {}
