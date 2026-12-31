import { PartialType } from '@nestjs/mapped-types';
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateVehiculeDto {
  @IsString() @IsNotEmpty({ message: "L'immatriculation est obligatoire" }) @MaxLength(20)
  immatriculation: string;

  @IsOptional() @IsString() @MaxLength(50)
  marque?: string;

  @IsOptional() @IsString() @MaxLength(50)
  modele?: string;

  @IsOptional() @IsInt() @Min(1950) @Max(2100)
  annee?: number;

  @IsOptional() @IsIn(['ACTIF', 'INACTIF', 'MAINTENANCE'])
  statut?: string;

  @IsOptional() @IsString()
  cooperativeId?: string;
}

export class UpdateVehiculeDto extends PartialType(CreateVehiculeDto) {}
