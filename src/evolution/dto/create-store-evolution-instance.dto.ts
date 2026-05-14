import { IsBoolean, IsOptional, IsString, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateStoreEvolutionInstanceDto {
  @Transform(({ value }) => String(value ?? '').replace(/\D/g, ''))
  @IsString()
  @MinLength(12)
  number!: string;

  @IsOptional()
  @IsBoolean()
  qrcode?: boolean;
}
