import { IsString, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';

export class SendEvolutionTextDto {
  @Transform(({ value }) => String(value ?? '').replace(/\D/g, ''))
  @IsString()
  @MinLength(10)
  number!: string;

  @IsString()
  @MinLength(1)
  text!: string;
}
