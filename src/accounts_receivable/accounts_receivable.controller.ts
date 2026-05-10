import { Controller, Get, Post, Body, Patch, Param, Delete, HttpStatus, Res } from '@nestjs/common';
import type { Response } from 'express';
import { AccountsReceivableService } from './accounts_receivable.service';
import { CreateAccountsReceivableDto } from './dto/create-accounts_receivable.dto';
import { UpdateAccountsReceivableDto } from './dto/update-accounts_receivable.dto';
import { RescheduleInstallmentsDto } from './dto/reschedule-installments.dto';

@Controller('accounts-receivable')
export class AccountsReceivableController {
  constructor(private readonly accountsReceivableService: AccountsReceivableService) { }

  @Post()
  async create(@Body() createAccountsReceivableDto: CreateAccountsReceivableDto) {
    const account = await this.accountsReceivableService.create(createAccountsReceivableDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.CREATED,
      message: "Accounts receivable created successfully",
      data: account,
    };
  }

  @Get('all/:id')
  async findAll(@Param('id') id: string) {
    const accounts = await this.accountsReceivableService.findAll(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Accounts receivable retrieved successfully",
      data: accounts,
    };
  }

  @Post(':id/reschedule-installments')
  async rescheduleInstallments(
    @Param('id') id: string,
    @Body() body: RescheduleInstallmentsDto,
  ) {
    const result =
      await this.accountsReceivableService.reschedulePendingInstallments(id, body);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Installments rescheduled successfully",
      data: result,
    };
  }

  @Get(':id/booklet')
  async getPaymentBooklet(@Param('id') id: string, @Res() res: Response) {
    const { buffer, filename } = await this.accountsReceivableService.getPaymentBookletPdf(id);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': buffer.length,
    });

    res.status(HttpStatus.OK).send(buffer);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const account = await this.accountsReceivableService.findOne(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Accounts receivable retrieved successfully",
      data: account,
    };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateAccountsReceivableDto: UpdateAccountsReceivableDto) {
    const account = await this.accountsReceivableService.update(id, updateAccountsReceivableDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Accounts receivable updated successfully",
      data: account,
    };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.accountsReceivableService.remove(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Accounts receivable deleted successfully",
    };
  }
}
