import { UserRole } from '@/types/enums/user-role.enum';
import type { PanelPermissions } from '@/types/interfaces/panel-permissions';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
} from 'class-validator';

export class CreateUserDto {
  @IsString()
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @IsOptional()
  @MinLength(6, { message: 'password must be longer than or equal to 6 characters' })
  password?: string;

  @IsEnum(UserRole)
  @IsOptional()
  role?: UserRole;

  @IsObject()
  @IsOptional()
  panelPermissions?: PanelPermissions;

  @IsBoolean()
  @IsOptional()
  active?: boolean;

  @IsBoolean()
  @IsOptional()
  changedPassword?: boolean;

  /** Loja de vínculo (obrigatório para store_user quando criado por admin da conta). */
  @IsUUID()
  @IsOptional()
  storeId?: string;
}
