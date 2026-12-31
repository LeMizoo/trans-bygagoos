import { IsEmail, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class CreateStructureDto {
  @IsString() @IsNotEmpty({ message: 'Le nom est obligatoire' }) @MaxLength(100)
  nom: string;

  @IsString()
  @Matches(/^[A-Z0-9-]{2,20}$/, { message: 'Le code contient 2 à 20 majuscules, chiffres ou tirets' })
  code: string;

  @IsOptional() @IsString() @MaxLength(200)
  adresse?: string;

  @IsOptional() @IsString() @MaxLength(30)
  telephone?: string;

  @IsOptional() @IsEmail({}, { message: 'Adresse email invalide' })
  email?: string;
}
