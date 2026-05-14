import { IsIn, IsOptional, IsString, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';

export class SendEvolutionMediaDto {
  @Transform(({ value }) => String(value ?? '').replace(/\D/g, ''))
  @IsString()
  @MinLength(10)
  number!: string;

  @IsIn(['image', 'document', 'video', 'audio'])
  mediatype!: 'image' | 'document' | 'video' | 'audio';

  @IsString()
  @MinLength(1)
  mimetype!: string;

  @IsString()
  @MinLength(1)
  media!: string;

  @IsOptional()
  @IsString()
  fileName?: string;

  @IsOptional()
  @IsString()
  caption?: string;
}
