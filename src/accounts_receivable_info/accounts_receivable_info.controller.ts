import { Controller, Get, Post, Body, Patch, Param, Delete, HttpStatus } from '@nestjs/common';
import { AccountsReceivableInfoService } from './accounts_receivable_info.service';
import { CreateAccountsReceivableInfoDto } from './dto/create-accounts_receivable_info.dto';
import { UpdateAccountsReceivableInfoDto } from './dto/update-accounts_receivable_info.dto';

@Controller('accounts-receivable-info')
export class AccountsReceivableInfoController {
  constructor(private readonly accountsReceivableInfoService: AccountsReceivableInfoService) { }

  @Post()
  async create(@Body() createAccountsReceivableInfoDto: CreateAccountsReceivableInfoDto) {
    const accountInfo = await this.accountsReceivableInfoService.create(createAccountsReceivableInfoDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.CREATED,
      message: "Accounts receivable installment created successfully",
      data: accountInfo,
    };
  }

  @Get('all/:id')
  async findAll(@Param('id') id: string) {
    const accountInfos = await this.accountsReceivableInfoService.findAll(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Accounts receivable installments retrieved successfully",
      data: accountInfos,
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const accountInfo = await this.accountsReceivableInfoService.findOne(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Accounts receivable installment retrieved successfully",
      data: accountInfo,
    };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateAccountsReceivableInfoDto: UpdateAccountsReceivableInfoDto) {
    const accountInfo = await this.accountsReceivableInfoService.update(id, updateAccountsReceivableInfoDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Accounts receivable installment updated successfully",
      data: accountInfo,
    };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.accountsReceivableInfoService.remove(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Accounts receivable installment deleted successfully",
    };
  }
}
