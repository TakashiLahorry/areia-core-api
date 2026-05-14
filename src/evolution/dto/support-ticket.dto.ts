import { IsBoolean, IsString, MaxLength, MinLength } from 'class-validator';

export class SupportTicketDto {
  @IsString()
  @MinLength(1)
  @MaxLength(4000)
  message!: string;

  @IsBoolean()
  preferStoreWhatsappInstance!: boolean;
}
