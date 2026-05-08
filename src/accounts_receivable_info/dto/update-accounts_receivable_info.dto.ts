import { PartialType } from '@nestjs/mapped-types';
import { CreateAccountsReceivableInfoDto } from './create-accounts_receivable_info.dto';

export class UpdateAccountsReceivableInfoDto extends PartialType(CreateAccountsReceivableInfoDto) {}
