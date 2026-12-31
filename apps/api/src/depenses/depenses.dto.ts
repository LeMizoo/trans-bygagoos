import { OmitType, PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import { IsDateString, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString, Max, MaxLength } from 'class-validator';

export class CreateDepenseDto {
  @IsString() @IsNotEmpty({ message: 'La catégorie est obligatoire' }) @MaxLength(50)
  type: string;

  @Type(() => Number)
  @IsNumber({}, { message: 'Le montant doit être un nombre' })
  @IsPositive({ message: 'Le montant doit être supérieur à zéro' })
  @Max(1_000_000_000)
  montant: number;

  @IsOptional() @IsString() @MaxLength(500)
  description?: string;

  @IsOptional() @IsDateString({}, { message: 'Date invalide' })
  date?: string;

  /** Membre concerné. Par défaut, la personne connectée. */
  @IsOptional() @IsString()
  userId?: string;
}

export class UpdateDepenseDto extends PartialType(OmitType(CreateDepenseDto, ['userId'])) {}
