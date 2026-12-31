import { IsString, Matches } from 'class-validator';

export class LoginByCodeDto {
  @IsString()
  @Matches(/^BYG-(CH|LV)[0-9]{3,6}$/, { message: "Code d'accès invalide. Exemple : BYG-CH001" })
  codeAcces: string;

  @IsString()
  @Matches(/^[0-9]{4,6}$/, { message: 'Le PIN contient 4 à 6 chiffres' })
  pin: string;
}
