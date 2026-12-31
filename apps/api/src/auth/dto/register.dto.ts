import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsEmail({}, { message: 'Adresse email invalide' })
  @MaxLength(254)
  email: string;

  // bcrypt ignore tout ce qui dépasse 72 octets.
  @IsString()
  @MinLength(8, { message: 'Le mot de passe doit contenir au moins 8 caractères' })
  @MaxLength(72, { message: 'Le mot de passe ne peut pas dépasser 72 caractères' })
  password: string;

  @IsString()
  @IsNotEmpty({ message: 'Le nom est obligatoire' })
  @MaxLength(100)
  nom: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  prenom?: string;

  /** Le rôle se déduit de l'activité choisie ; il n'est jamais accepté tel quel. */
  @IsIn(['flotte', 'coop'], { message: "Choisissez un type d'activité" })
  activite: 'flotte' | 'coop';
}
