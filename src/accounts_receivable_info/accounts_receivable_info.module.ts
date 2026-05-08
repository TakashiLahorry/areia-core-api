import { Module } from '@nestjs/common';
import { AccountsReceivableInfoService } from './accounts_receivable_info.service';
import { AccountsReceivableInfoController } from './accounts_receivable_info.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccountsReceivableInfo } from './entities/accounts_receivable_info.entity';
import { AccountsReceivable } from '@/accounts_receivable/entities/accounts_receivable.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AccountsReceivableInfo, AccountsReceivable])],
  controllers: [AccountsReceivableInfoController],
  providers: [AccountsReceivableInfoService],
})
export class AccountsReceivableInfoModule {}
