import { PartialType } from '@nestjs/mapped-types';
import { IsDateString, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateAbonnementDto {
  @IsString() @IsNotEmpty() @MaxLength(100)
  nom: string;

  @IsIn(['FLOTTE', 'COOP'])
  type: string;

  @IsString() @MaxLength(50)
  formule: string;

  @IsNumber() @Min(0)
  prix: number;

  @IsOptional() @IsIn(['ACTIF', 'INACTIF'])
  statut?: string;

  @IsDateString()
  debut: string;

  @IsDateString()
  fin: string;

  @IsOptional() @IsInt() @Min(0)
  vehiculesMax?: number;

  @IsOptional() @IsInt() @Min(0)
  chauffeursMax?: number;

  @IsOptional() @IsInt() @Min(0)
  livreursMax?: number;
}

export class UpdateAbonnementDto extends PartialType(CreateAbonnementDto) {}
