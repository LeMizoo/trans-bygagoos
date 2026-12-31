import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';

export class PlanDto {
  @IsString() @MaxLength(50)
  nom: string;

  @IsNumber() @Min(0)
  prix: number;

  @IsInt() @Min(0)
  vehiculesMax: number;

  @IsOptional() @IsInt() @Min(0)
  chauffeursMax?: number;

  @IsOptional() @IsInt() @Min(0)
  livreursMax?: number;

  @IsBoolean()
  actif: boolean;
}

export class UpdateParametresDto {
  @IsOptional() @IsNumber() @Min(0)
  prixBaseKm?: number;

  @IsOptional() @IsNumber() @Min(0)
  prixParKm?: number;

  @IsOptional() @IsNumber() @Min(0)
  tarifLocationJournaliere?: number;

  @IsOptional() @IsNumber() @Min(0) @Max(100)
  commissionFlotte?: number;

  @IsOptional() @IsNumber() @Min(0) @Max(100)
  commissionCoop?: number;

  @IsOptional() @IsInt() @Min(0) @Max(365)
  delaiPaiement?: number;

  @IsOptional() @IsString() @MaxLength(10)
  monnaie?: string;

  @IsOptional() @IsIn(['fr', 'mg', 'en'])
  langue?: string;

  @IsOptional() @IsBoolean()
  notificationsActives?: boolean;

  @IsOptional() @IsBoolean()
  maintenanceMode?: boolean;

  @IsOptional() @IsNumber() @Min(0) @Max(100)
  reductionAnnuelleFlotte?: number;

  @IsOptional() @IsNumber() @Min(0) @Max(100)
  reductionAnnuelleCoop?: number;

  @IsOptional() @IsArray() @ArrayMaxSize(20) @ValidateNested({ each: true }) @Type(() => PlanDto)
  plansFlotte?: PlanDto[];

  @IsOptional() @IsArray() @ArrayMaxSize(20) @ValidateNested({ each: true }) @Type(() => PlanDto)
  plansCoop?: PlanDto[];
}
