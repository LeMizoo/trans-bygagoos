import { IsOptional, IsString, MaxLength } from 'class-validator';

export class PointageDto {
  @IsOptional() @IsString() @MaxLength(200)
  localisation?: string;
}
