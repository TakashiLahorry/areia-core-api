import { PartialType } from '@nestjs/mapped-types';
import { CreateAccountsReceivableDto } from './create-accounts_receivable.dto';

export class UpdateAccountsReceivableDto extends PartialType(CreateAccountsReceivableDto) {}
