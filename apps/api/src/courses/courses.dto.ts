import { IsIn, IsNumber, IsOptional, IsString, Max, MaxLength, Min, IsPositive, ValidateIf } from 'class-validator';

export const TYPES_COURSE = ['NORMALE', 'ADY_VAROTRA', 'LOCATION_JOURNALIERE', 'TOUR', 'FORFAIT'];

export class CreateCourseDto {
  @IsOptional() @IsIn(TYPES_COURSE, { message: 'Type de course inconnu' })
  type?: string;

  @IsOptional() @IsString() @MaxLength(200)
  depart?: string;

  @IsOptional() @IsString() @MaxLength(200)
  arrivee?: string;

  /** Distance en km. Pour une course normale, le prix est calculé par le serveur. */
  @IsOptional() @IsNumber() @IsPositive({ message: 'La distance doit être positive' }) @Max(2000)
  distance?: number;

  @ValidateIf((o) => o.type !== 'LOCATION_JOURNALIERE' && o.distance === undefined)
  @IsNumber({}, { message: 'Le montant est obligatoire' }) @Min(1) @Max(100_000_000)
  prix?: number;

  @IsOptional() @IsString()
  motoId?: string;
}
