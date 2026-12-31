import { Type } from 'class-transformer';
import { IsIn, IsNumber, IsOptional, IsPositive, IsString, Max, MaxLength } from 'class-validator';

export class CreateVersementDto {
  @Type(() => Number)
  @IsNumber({}, { message: 'Le montant doit être un nombre' })
  @IsPositive({ message: 'Le montant doit être supérieur à zéro' })
  @Max(1_000_000_000)
  montant: number;

  @IsOptional() @IsString() @MaxLength(50)
  mode?: string;

  @IsOptional() @IsString() @MaxLength(100)
  reference?: string;
}

export class TraiterVersementDto {
  @IsIn(['VALIDE', 'REFUSE'], { message: 'Décision inconnue' })
  statut: 'VALIDE' | 'REFUSE';

  @IsOptional() @IsString() @MaxLength(500)
  commentaire?: string;
}
