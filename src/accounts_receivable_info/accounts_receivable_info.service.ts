import { AccountsReceivable } from '@/accounts_receivable/entities/accounts_receivable.entity';
import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateAccountsReceivableInfoDto } from './dto/create-accounts_receivable_info.dto';
import { UpdateAccountsReceivableInfoDto } from './dto/update-accounts_receivable_info.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { AccountsReceivableInfo } from './entities/accounts_receivable_info.entity';
import { Repository } from 'typeorm';

@Injectable()
export class AccountsReceivableInfoService {
  constructor(
    @InjectRepository(AccountsReceivableInfo)
    private readonly accountsReceivableInfoRepository: Repository<AccountsReceivableInfo>,

    @InjectRepository(AccountsReceivable)
    private readonly accountsReceivableRepository: Repository<AccountsReceivable>,
  ) { }

  async create(createAccountsReceivableInfoDto: CreateAccountsReceivableInfoDto) {
    const accountsReceivable = await this.accountsReceivableRepository.findOne({
      where: { id: createAccountsReceivableInfoDto.accountsReceivable },
    });
    if (!accountsReceivable) {
      throw new NotFoundException('Accounts receivable not found');
    }

    const accountsReceivableInfo = this.accountsReceivableInfoRepository.create({
      accounts_receivable: accountsReceivable,
      installment: createAccountsReceivableInfoDto.installment,
      dueDate: new Date(createAccountsReceivableInfoDto.dueDate),
      amount: createAccountsReceivableInfoDto.amount,
      penaltyFee: createAccountsReceivableInfoDto.penaltyFee ?? 0,
      interestFee: createAccountsReceivableInfoDto.interestFee ?? 0,
      totalAmount: createAccountsReceivableInfoDto.totalAmount,
      status: createAccountsReceivableInfoDto.status ?? 'pending',
      paymentDate: createAccountsReceivableInfoDto.paymentDate
        ? new Date(createAccountsReceivableInfoDto.paymentDate)
        : null,
    });

    return this.accountsReceivableInfoRepository.save(accountsReceivableInfo);
  }

  async findAll(id: string) {
    const accountsReceivable = await this.accountsReceivableRepository.findOne({
      where: { store: { id } },
    });
    if (!accountsReceivable) {
      throw new NotFoundException('Accounts receivable not found');
    }

    return this.accountsReceivableInfoRepository.find({
      where: { accounts_receivable: { id: accountsReceivable.id } },
      relations: ['accounts_receivable', 'accounts_receivable.store', 'accounts_receivable.order', 'accounts_receivable.customer', 'accounts_receivable.paymentPlan'],
      order: { installment: 'ASC' },
    });
  }

  async findOne(id: string) {
    const accountInfo = await this.accountsReceivableInfoRepository.findOne({
      where: { id },
      relations: ['accounts_receivable', 'accounts_receivable.store', 'accounts_receivable.order', 'accounts_receivable.customer', 'accounts_receivable.paymentPlan'],
    });
    if (!accountInfo) {
      throw new NotFoundException('Accounts receivable installment not found');
    }

    return accountInfo;
  }

  async update(id: string, updateAccountsReceivableInfoDto: UpdateAccountsReceivableInfoDto) {
    const accountInfo = await this.accountsReceivableInfoRepository.findOne({
      where: { id },
      relations: ['accounts_receivable'],
    });
    if (!accountInfo) {
      throw new NotFoundException('Accounts receivable installment not found');
    }

    if (updateAccountsReceivableInfoDto.accountsReceivable) {
      const accountsReceivable = await this.accountsReceivableRepository.findOne({
        where: { id: updateAccountsReceivableInfoDto.accountsReceivable },
      });
      if (!accountsReceivable) {
        throw new NotFoundException('Accounts receivable not found');
      }
      accountInfo.accounts_receivable = accountsReceivable;
    }

    accountInfo.installment = updateAccountsReceivableInfoDto.installment ?? accountInfo.installment;
    accountInfo.dueDate = updateAccountsReceivableInfoDto.dueDate
      ? new Date(updateAccountsReceivableInfoDto.dueDate)
      : accountInfo.dueDate;
    accountInfo.amount = updateAccountsReceivableInfoDto.amount ?? accountInfo.amount;
    accountInfo.penaltyFee = updateAccountsReceivableInfoDto.penaltyFee ?? accountInfo.penaltyFee;
    accountInfo.interestFee = updateAccountsReceivableInfoDto.interestFee ?? accountInfo.interestFee;
    accountInfo.totalAmount = updateAccountsReceivableInfoDto.totalAmount ?? accountInfo.totalAmount;
    accountInfo.status = updateAccountsReceivableInfoDto.status ?? accountInfo.status;
    accountInfo.paymentDate = updateAccountsReceivableInfoDto.paymentDate
      ? new Date(updateAccountsReceivableInfoDto.paymentDate)
      : accountInfo.paymentDate;

    return this.accountsReceivableInfoRepository.save(accountInfo);
  }

  async remove(id: string) {
    const accountInfo = await this.accountsReceivableInfoRepository.findOne({ where: { id } });
    if (!accountInfo) {
      throw new NotFoundException('Accounts receivable installment not found');
    }

    return this.accountsReceivableInfoRepository.remove(accountInfo);
  }
}
