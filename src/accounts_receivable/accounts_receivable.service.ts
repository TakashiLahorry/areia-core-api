import { Customer } from '@/customers/entities/customer.entity';
import { PdfRendererService } from '@/documents/pdf-renderer.service';
import { Order } from '@/orders/entities/order.entity';
import { PaymentPlan } from '@/payment_plans/entities/payment_plan.entity';
import { Store } from '@/stores/entities/store.entity';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateAccountsReceivableDto } from './dto/create-accounts_receivable.dto';
import { UpdateAccountsReceivableDto } from './dto/update-accounts_receivable.dto';
import { RescheduleInstallmentsDto } from './dto/reschedule-installments.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccountsReceivable } from './entities/accounts_receivable.entity';
import { AccountsReceivableInfo } from '@/accounts_receivable_info/entities/accounts_receivable_info.entity';

export interface CreateAccountsReceivableResult {
  account: AccountsReceivable;
  installments: AccountsReceivableInfo[];
  paymentBookletPdfBase64?: string;
  warning?: string;
}

export interface PaymentBookletPdfResult {
  buffer: Buffer;
  filename: string;
}

export interface RescheduleInstallmentsResult {
  account: AccountsReceivable;
  paymentBookletPdfBase64?: string;
}

@Injectable()
export class AccountsReceivableService {
  constructor(
    @InjectRepository(AccountsReceivable)
    private readonly accountsReceivableRepository: Repository<AccountsReceivable>,

    @InjectRepository(AccountsReceivableInfo)
    private readonly accountsReceivableInfoRepository: Repository<AccountsReceivableInfo>,

    @InjectRepository(Store)
    private readonly storeRepository: Repository<Store>,

    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,

    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,

    private readonly pdfRenderer: PdfRendererService,
  ) { }

  async create(
    createAccountsReceivableDto: CreateAccountsReceivableDto,
  ): Promise<CreateAccountsReceivableResult> {
    const store = await this.storeRepository.findOne({
      where: { id: createAccountsReceivableDto.store },
    });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    const order = await this.orderRepository.findOne({
      where: { id: createAccountsReceivableDto.order },
      relations: ['store', 'paymentPlan'],
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    if (order.store.id !== store.id) {
      throw new ConflictException(
        'Order does not belong to the informed store',
      );
    }

    const customer = await this.customerRepository.findOne({
      where: { id: createAccountsReceivableDto.customer },
    });
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    const orderWithPaymentPlan = await this.orderRepository.findOne({
      where: { id: order.id },
      relations: ['paymentPlan', 'paymentPlan.store'],
    });
    if (!orderWithPaymentPlan?.paymentPlan) {
      throw new ConflictException(
        'Order must have a payment plan to generate accounts receivable',
      );
    }

    const paymentPlan = orderWithPaymentPlan.paymentPlan;
    if (paymentPlan.store.id !== store.id) {
      throw new ConflictException(
        'Order payment plan does not belong to the informed store',
      );
    }

    const existingAccount = await this.accountsReceivableRepository.findOne({
      where: { order: { id: order.id } },
      relations: [
        'store',
        'order',
        'customer',
        'paymentPlan',
        'accounts_receivable_info',
      ],
    });
    if (existingAccount) {
      return {
        account: existingAccount,
        installments: existingAccount.accounts_receivable_info ?? [],
      };
    }

    return this.accountsReceivableRepository.manager.transaction(
      async (manager) => {
        const accountRepo = manager.getRepository(AccountsReceivable);
        const accountInfoRepo = manager.getRepository(AccountsReceivableInfo);

        const account = accountRepo.create({
          store,
          order,
          customer,
          paymentPlan,
          installments: createAccountsReceivableDto.installments ?? 1,
          amount: createAccountsReceivableDto.amount,
          discount: createAccountsReceivableDto.discount ?? 0,
          downPaymentAmount: createAccountsReceivableDto.downPaymentAmount ?? 0,
          totalAmount: createAccountsReceivableDto.totalAmount,
        });

        const savedAccount = await accountRepo.save(account);

        let installments: AccountsReceivableInfo[] = [];
        let warning: string | undefined;
        let paymentBookletPdfBase64: string | undefined;

        const shouldGenerateInstallments =
          Boolean(paymentPlan?.generateInstallments) &&
          Number(paymentPlan?.quantityInstallments ?? 0) > 1;
        if (shouldGenerateInstallments && paymentPlan) {
          installments = await this.generateInstallments(
            savedAccount,
            paymentPlan,
            accountInfoRepo,
          );

          if (paymentPlan.printsPaymentBooklet) {
            const bookletBuffer = await this.buildBookletPdf(
              savedAccount,
              installments,
            );
            paymentBookletPdfBase64 = bookletBuffer.toString('base64');
          }
        }

        const accountWithRelations = await accountRepo.findOne({
          where: { id: savedAccount.id },
          relations: [
            'store',
            'order',
            'customer',
            'paymentPlan',
            'accounts_receivable_info',
          ],
        });

        if (!accountWithRelations) {
          throw new NotFoundException(
            'Accounts receivable not found after create',
          );
        }

        return {
          account: accountWithRelations,
          installments,
          paymentBookletPdfBase64,
          warning,
        };
      },
    );
  }

  async findAll(storeId: string) {
    const store = await this.storeRepository.findOne({
      where: { id: storeId },
    });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    return this.accountsReceivableRepository.find({
      where: { store: { id: storeId } },
      relations: [
        'store',
        'order',
        'customer',
        'paymentPlan',
        'accounts_receivable_info',
      ],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string) {
    const account = await this.accountsReceivableRepository.findOne({
      where: { id },
      relations: [
        'store',
        'order',
        'customer',
        'paymentPlan',
        'accounts_receivable_info',
      ],
    });
    if (!account) {
      throw new NotFoundException('Accounts receivable not found');
    }

    return account;
  }

  async update(
    id: string,
    updateAccountsReceivableDto: UpdateAccountsReceivableDto,
  ) {
    const account = await this.accountsReceivableRepository.findOne({
      where: { id },
      relations: ['paymentPlan'],
    });
    if (!account) {
      throw new NotFoundException('Accounts receivable not found');
    }

    account.installments =
      updateAccountsReceivableDto.installments ?? account.installments;
    account.amount = updateAccountsReceivableDto.amount ?? account.amount;
    account.discount = updateAccountsReceivableDto.discount ?? account.discount;
    account.downPaymentAmount =
      updateAccountsReceivableDto.downPaymentAmount ??
      account.downPaymentAmount;
    account.totalAmount =
      updateAccountsReceivableDto.totalAmount ?? account.totalAmount;

    return this.accountsReceivableRepository.save(account);
  }

  async remove(id: string) {
    const account = await this.accountsReceivableRepository.findOne({
      where: { id },
      relations: ['accounts_receivable_info'],
    });
    if (!account) {
      throw new NotFoundException('Accounts receivable not found');
    }

    const infos = account.accounts_receivable_info ?? [];
    if (infos.some((i) => i.status === 'paid')) {
      throw new ConflictException(
        'Cannot delete accounts receivable that has paid installments',
      );
    }

    return this.accountsReceivableRepository.remove(account);
  }

  /**
   * Recria apenas parcelas em aberto (pending/overdue) a partir da nova data do 1º vencimento.
   * Parcelas já pagas permanecem inalteradas (valores e status).
   */
  async reschedulePendingInstallments(
    id: string,
    dto: RescheduleInstallmentsDto,
  ): Promise<RescheduleInstallmentsResult> {
    return this.accountsReceivableRepository.manager.transaction(async manager => {
      const accountRepo = manager.getRepository(AccountsReceivable);
      const infoRepo = manager.getRepository(AccountsReceivableInfo);

      const account = await accountRepo.findOne({
        where: { id },
        relations: [
          'store',
          'order',
          'customer',
          'paymentPlan',
          'accounts_receivable_info',
        ],
      });

      if (!account) {
        throw new NotFoundException('Accounts receivable not found');
      }

      const paymentPlan = account.paymentPlan;
      const shouldGenerate =
        Boolean(paymentPlan?.generateInstallments) &&
        Number(paymentPlan?.quantityInstallments ?? 0) > 1;

      if (!shouldGenerate || !paymentPlan) {
        throw new ConflictException(
          'This account does not use installment carnê generation',
        );
      }

      const allInfos = [...(account.accounts_receivable_info ?? [])];
      const paid = allInfos.filter((i) => i.status === 'paid');
      const pending = allInfos.filter((i) => i.status !== 'paid');

      if (pending.length === 0) {
        throw new ConflictException('There are no open installments to reschedule');
      }

      const sortedPending = [...pending].sort(
        (a, b) => Number(a.installment) - Number(b.installment),
      );
      const quantity = sortedPending.length;
      const totalPendingAmount = Number(
        sortedPending
          .reduce((s, row) => s + Number(row.amount ?? row.totalAmount ?? 0), 0)
          .toFixed(2),
      );

      const perInstallmentAmount = Number(
        (totalPendingAmount / quantity).toFixed(2),
      );
      const roundingDiff = Number(
        (totalPendingAmount - perInstallmentAmount * quantity).toFixed(2),
      );

      const installmentInterval = Number(paymentPlan.installmentInterval ?? 0);

      let anchor = new Date(`${dto.firstDueDate}T12:00:00`);
      if (Number.isNaN(anchor.getTime())) {
        throw new ConflictException('Invalid firstDueDate');
      }

      for (const row of sortedPending) {
        await infoRepo.remove(row);
      }

      const newRows: AccountsReceivableInfo[] = [];
      for (let i = 0; i < quantity; i++) {
        const dueDate = new Date(anchor);
        const offsetDays =
          installmentInterval > 0 ? installmentInterval * i : 0;
        dueDate.setDate(dueDate.getDate() + offsetDays);

        const amount =
          i === quantity - 1
            ? Number((perInstallmentAmount + roundingDiff).toFixed(2))
            : perInstallmentAmount;

        const installmentNum = sortedPending[i].installment;

        newRows.push(
          infoRepo.create({
            accounts_receivable: account,
            installment: installmentNum,
            dueDate,
            amount,
            penaltyFee: 0,
            interestFee: 0,
            totalAmount: amount,
            status: 'pending',
            paymentDate: null,
          }),
        );
      }

      const savedPending = await infoRepo.save(newRows);

      let paymentBookletPdfBase64: string | undefined;
      if (paymentPlan.printsPaymentBooklet) {
        const merged = [...paid, ...savedPending].sort(
          (a, b) => Number(a.installment) - Number(b.installment),
        );
        const bookletBuffer = await this.buildBookletPdf(account, merged);
        paymentBookletPdfBase64 = bookletBuffer.toString('base64');
      }

      const refreshed = await accountRepo.findOne({
        where: { id: account.id },
        relations: [
          'store',
          'order',
          'customer',
          'paymentPlan',
          'accounts_receivable_info',
        ],
      });

      if (!refreshed) {
        throw new NotFoundException('Accounts receivable not found after reschedule');
      }

      return {
        account: refreshed,
        paymentBookletPdfBase64,
      };
    });
  }

  async getPaymentBookletPdf(id: string): Promise<PaymentBookletPdfResult> {
    const account = await this.accountsReceivableRepository.findOne({
      where: { id },
      relations: [
        'store',
        'order',
        'customer',
        'paymentPlan',
        'accounts_receivable_info',
      ],
    });
    if (!account) {
      throw new NotFoundException('Accounts receivable not found');
    }

    if (!account.paymentPlan?.printsPaymentBooklet) {
      throw new ConflictException(
        'Payment plan is not configured to print payment booklet',
      );
    }

    const installments = [...(account.accounts_receivable_info ?? [])].sort(
      (a, b) => Number(a.installment) - Number(b.installment),
    );
    if (!installments.length) {
      throw new ConflictException(
        'No installments found to generate payment booklet',
      );
    }

    const buffer = await this.buildBookletPdf(account, installments);
    return {
      buffer,
      filename: `carne-${account.id}.pdf`,
    };
  }

  private async generateInstallments(
    account: AccountsReceivable,
    paymentPlan: PaymentPlan,
    accountInfoRepo: Repository<AccountsReceivableInfo>,
  ) {
    const quantity = Number(paymentPlan.quantityInstallments ?? 1);
    const installmentInterval = Number(paymentPlan.installmentInterval ?? 0);
    const totalAmount = Number(account.totalAmount ?? 0);
    const perInstallmentAmount = Number((totalAmount / quantity).toFixed(2));
    const roundingDiff = Number(
      (totalAmount - perInstallmentAmount * quantity).toFixed(2),
    );

    const installments: AccountsReceivableInfo[] = [];
    const now = new Date();

    for (let i = 1; i <= quantity; i++) {
      const offsetDays = installmentInterval > 0 ? installmentInterval * i : 0;
      const dueDate = new Date(now);
      dueDate.setDate(dueDate.getDate() + offsetDays);

      const amount =
        i === quantity
          ? Number((perInstallmentAmount + roundingDiff).toFixed(2))
          : perInstallmentAmount;

      installments.push(
        accountInfoRepo.create({
          accounts_receivable: account,
          installment: i,
          dueDate,
          amount,
          penaltyFee: 0,
          interestFee: 0,
          totalAmount: amount,
          status: 'pending',
          paymentDate: null,
        }),
      );
    }

    return accountInfoRepo.save(installments);
  }

  private async buildBookletPdf(
    account: AccountsReceivable,
    installments: AccountsReceivableInfo[],
  ) {
    const sortedInstallments = [...installments].sort(
      (a, b) => Number(a.installment) - Number(b.installment),
    );
    const rowsHtml: string[] = [];
    for (const installment of sortedInstallments) {
      rowsHtml.push(this.buildInstallmentRowHtml(account, installment));
    }

    const total = Number(account.totalAmount ?? 0);
    const downPayment = Number(account.downPaymentAmount ?? 0);
    const amount = Number(account.amount ?? total);
    const firstDueDate = sortedInstallments[0]?.dueDate;
    const customerName = account.customer?.name || 'Cliente';
    const orderCode = account.order?.code || account.order?.id || account.id;
    const storeName = account.store?.name || 'Sua empresa';
    const storeSubtitle = account.store?.description || 'Produtos e Servicos';
    const storeAddress = account.store?.address || '';
    const storeCityState = [account.store?.city, account.store?.state]
      .filter(Boolean)
      .join(' - ');
    const storeContact = [account.store?.cellphone, account.store?.email]
      .filter(Boolean)
      .join(' | ');

    const html = `
      <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com"/>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet"/>
        <style>
          * { box-sizing: border-box; }
          body {
            margin: 0;
            color: #0f172a;
            font-family: Inter, Arial, sans-serif;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .sheet {
            padding: 12px 12px 18px;
          }
          .header {
            border: 1px solid #d6dff3;
            border-radius: 10px;
            padding: 10px 12px;
            display: grid;
            grid-template-columns: 1.1fr 1fr 1fr;
            gap: 12px;
            margin-bottom: 8px;
          }
          .brand {
            display: flex;
            gap: 10px;
            align-items: flex-start;
          }
          .logo-dot {
            width: 28px;
            height: 28px;
            border-radius: 50%;
            background: #081a3a;
            flex-shrink: 0;
            margin-top: 2px;
          }
          .brand-name {
            margin: 0 0 2px;
            font-size: 18px;
            line-height: 1.1;
            font-weight: 800;
            color: #0f172a;
            text-transform: uppercase;
          }
          .brand-sub {
            margin: 0 0 8px;
            font-size: 13px;
            color: #475569;
            font-weight: 500;
          }
          .plan-title {
            margin: 0 0 4px;
            font-size: 14px;
            font-weight: 800;
            color: #081a3a;
            text-transform: uppercase;
          }
          .line {
            margin: 0 0 2px;
            font-size: 11px;
            color: #334155;
          }
          .instructions {
            margin-top: 8px;
            border: 1px solid #d6dff3;
            border-radius: 8px;
            background: #f7f9ff;
            padding: 8px 10px;
          }
          .instructions-title {
            margin: 0 0 4px;
            font-size: 12px;
            color: #081a3a;
            font-weight: 700;
          }
          .instructions-item {
            margin: 0 0 3px;
            font-size: 11px;
            color: #334155;
          }
          .summary {
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            overflow: hidden;
          }
          .summary-head {
            background: #081a3a;
            color: #ffffff;
            font-size: 11px;
            font-weight: 700;
            padding: 6px 8px;
            text-transform: uppercase;
            letter-spacing: 0.04em;
          }
          .summary-row {
            display: flex;
            justify-content: space-between;
            gap: 8px;
            padding: 4px 8px;
            border-top: 1px solid #f1f5f9;
            font-size: 11px;
            color: #334155;
          }
          .summary-row.total {
            font-weight: 800;
            color: #081a3a;
          }
          .cutline {
            margin: 10px 0;
            border-top: 1px dashed #cbd5e1;
          }
          .installment {
            border: 1px solid #e5e7eb;
            border-radius: 10px;
            margin-bottom: 6px;
            display: grid;
            grid-template-columns: 108px 1fr 150px;
            min-height: 72px;
          }
          .stub {
            border-right: 1px dashed #cbd5e1;
            background: #f8fafc;
            padding: 5px 8px;
            display: flex;
            flex-direction: column;
            justify-content: center;
            text-align: center;
          }
          .stub-label {
            font-size: 9px;
            margin: 0 0 2px;
            text-transform: uppercase;
          }
          .stub-number {
            margin: 0;
            font-size: 24px;
            line-height: 0.95;
            font-weight: 800;
            color: #081a3a;
          }
          .stub-total {
            font-size: 10px;
            margin: 1px 0 0;
          }
          .info {
            padding: 6px 10px;
            border-right: 1px dashed #cbd5e1;
          }
          .info-line {
            margin: 0 0 1px;
            font-size: 10px;
            color: #334155;
          }
          .charge {
            padding: 6px 10px;
            display: flex;
            flex-direction: column;
            justify-content: center;
            text-align: left;
          }
          .charge-label {
            margin: 0 0 1px;
            font-size: 10px;
            color: #475569;
          }
          .charge-value {
            margin: 0 0 2px;
            font-size: 20px;
            line-height: 1;
            font-weight: 800;
            color: #081a3a;
          }
          .charge-meta {
            margin: 0;
            font-size: 9px;
            line-height: 1.2;
            color: #475569;
          }
          .installment {
            position: relative;
            border: 1px solid #e5e7eb;
            border-radius: 12px;
            margin-bottom: 8px;
            display: grid;
            grid-template-columns: 110px 1fr 190px;
            overflow: hidden;
            background: #ffffff;
          }

          .installment-accent {
            position: absolute;
            left: 0;
            top: 0;
            bottom: 0;
            width: 4px;
            background: #081a3a;
          }

          .stub {
            border-right: 1px dashed #cbd5e1;
            background: #f8fafc;
            padding: 10px 8px;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
          }

          .stub-label {
            margin: 0 0 4px;
            font-size: 10px;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: .05em;
          }

          .stub-number {
            margin: 0;
            font-size: 30px;
            line-height: 1;
            font-weight: 800;
            color: #081a3a;
          }

          .stub-total {
            margin: 4px 0 8px;
            font-size: 11px;
            color: #475569;
          }

          .status-badge {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            padding: 4px 10px;
            border-radius: 999px;
            font-size: 9px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: .04em;
          }

          .status-badge.pending {
            background: #fef3c7;
            color: #92400e;
          }

          .status-badge.paid {
            background: #166534;
            color: #dcfce7;
          }

          .info {
            padding: 12px 14px;
            border-right: 1px dashed #cbd5e1;
          }

          .installment-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 12px;
          }

          .installment-title {
            font-size: 13px;
            font-weight: 800;
            color: #081a3a;
            letter-spacing: .03em;
          }

          .installment-due {
            font-size: 11px;
            color: #475569;
            font-weight: 600;
          }

          .divider {
            height: 1px;
            background: #e2e8f0;
            margin: 10px 0 12px;
          }

          .info-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px 18px;
          }

          .info-item {
            display: flex;
            flex-direction: column;
            padding-bottom: 6px;
            border-bottom: 1px dashed #e2e8f0;
          }

          .info-label {
            margin-bottom: 3px;
            font-size: 9px;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: .05em;
          }

          .info-value {
            font-size: 11px;
            color: #0f172a;
            line-height: 1.35;
          }

          .info-value.emphasis {
            font-size: 13px;
            font-weight: 800;
            color: #081a3a;
          }

          .charge {
            padding: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #f8fafc;
          }

          .charge-card {
            width: 100%;
            border: 1px solid #dbe4f0;
            border-radius: 10px;
            background: #ffffff;
            padding: 12px;
          }

          .charge-label {
            margin: 0 0 6px;
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: .05em;
            color: #64748b;
          }

          .charge-value {
            margin: 0;
            font-size: 24px;
            line-height: 1;
            font-weight: 800;
            color: #081a3a;
          }

          .charge-divider {
            height: 1px;
            background: #e2e8f0;
            margin: 10px 0;
          }

          .charge-meta {
            margin: 0 0 2px;
            font-size: 10px;
            color: #475569;
            line-height: 1.35;
          }
        </style>
      </head>
      <body>
        <main class="sheet">
          <section class="header">
            <div>
              <div class="brand">
                <div>
                  <h1 class="brand-name">${this.escapeHtml(storeName)}</h1>
                  <p class="brand-sub">${this.escapeHtml(storeSubtitle)}</p>
                  <p class="line">${this.escapeHtml(storeAddress)}</p>
                  <p class="line">${this.escapeHtml(storeCityState)}</p>
                  <p class="line">${this.escapeHtml(storeContact)}</p>
                </div>
              </div>
            </div>
            <div>
              <h2 class="plan-title">Carne de pagamento</h2>
              <p class="line"><strong>Plano:</strong> ${Number(account.installments)}x mensais</p>
              <p class="line"><strong>Pedido:</strong> ${this.escapeHtml(orderCode)}</p>
              <p class="line"><strong>Cliente:</strong> ${this.escapeHtml(customerName)}</p>
              <div class="instructions">
                <p class="instructions-title">Instrucoes importantes</p>
                <p class="instructions-item">&#10003; Pague ate a data do vencimento.</p>
                <p class="instructions-item">&#10003; Apos o vencimento havera cobranca de juros e multa.</p>
                <p class="instructions-item">&#10003; Em caso de duvidas, entre em contato conosco.</p>
              </div>
            </div>
            <div class="summary">
              <div class="summary-head">Resumo do plano</div>
              <div class="summary-row"><span>Valor da compra:</span><span>R$ ${this.formatMoney(amount)}</span></div>
              <div class="summary-row"><span>Entrada:</span><span>R$ ${this.formatMoney(downPayment)}</span></div>
              <div class="summary-row"><span>Valor parcelado:</span><span>R$ ${this.formatMoney(total)}</span></div>
              <div class="summary-row"><span>Quantidade de parcelas:</span><span>${Number(account.installments)}</span></div>
              <div class="summary-row"><span>Primeiro vencimento:</span><span>${this.formatDate(firstDueDate)}</span></div>
              <div class="summary-row total"><span>Total do plano:</span><span>R$ ${this.formatMoney(total)}</span></div>
            </div>
          </section>
          <div class="cutline"></div>
          ${rowsHtml.join('\n')}
        </main>
      </body>
      </html>
    `;

    return this.pdfRenderer.htmlToPdf(html);
  }

  private buildInstallmentRowHtml(
    account: AccountsReceivable,
    installment: AccountsReceivableInfo,
  ) {
    const installmentStatus = installment.status || 'pending';
    const installmentAmount = Number(installment.amount ?? 0);
    const installmentNumber = Number(installment.installment ?? 0);
    const totalInstallments = Number(account.installments ?? 0);

    const customerName = account.customer?.name || '-';
    const customerPhone = account.customer?.phone || '-';

    const orderCode =
      account.order?.code ||
      account.order?.id ||
      '-';

    return `
      <section class="installment">
        <div class="installment-accent"></div>
  
        <div class="stub">
          <p class="stub-label">Parcela</p>
  
          <p class="stub-number">
            ${String(installmentNumber).padStart(2, '0')}
          </p>
  
          <p class="stub-total">
            de ${totalInstallments}
          </p>
  
          <span class="status-badge ${installmentStatus}">
            ${installmentStatus === 'paid' ? 'Paga' : 'Pendente'}
          </span>
        </div>
  
        <div class="info">
          <div class="installment-header">
            <div class="installment-title">
              PARCELA ${String(installmentNumber).padStart(2, '0')}
            </div>
  
            <div class="installment-due">
              Vence em ${this.formatDate(installment.dueDate)}
            </div>
          </div>
  
          <div class="divider"></div>
  
          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">Cliente</span>
              <strong class="info-value">
                ${this.escapeHtml(customerName)}
              </strong>
            </div>
  
            <div class="info-item">
              <span class="info-label">Telefone</span>
              <strong class="info-value">
                ${this.escapeHtml(customerPhone)}
              </strong>
            </div>
  
            <div class="info-item">
              <span class="info-label">Pedido</span>
              <strong class="info-value">
                ${this.escapeHtml(orderCode)}
              </strong>
            </div>
  
            <div class="info-item">
              <span class="info-label">Emissão</span>
              <strong class="info-value">
                ${this.formatDate(new Date())}
              </strong>
            </div>
  
            <div class="info-item">
              <span class="info-label">Valor da parcela</span>
              <strong class="info-value emphasis">
                R$ ${this.formatMoney(installmentAmount)}
              </strong>
            </div>
          </div>
        </div>
  
        <div class="charge">
          <div class="charge-card">
            <p class="charge-label">
              Valor a pagar
            </p>
  
            <p class="charge-value">
              R$ ${this.formatMoney(installmentAmount)}
            </p>
  
            <div class="charge-divider"></div>
  
            <p class="charge-meta">
              Após vencimento:
            </p>
  
            <p class="charge-meta">
              Juros e multa conforme plano.
            </p>
          </div>
        </div>
      </section>
    `;
  }

  private formatMoney(value: number): string {
    return Number(value ?? 0)
      .toFixed(2)
      .replace('.', ',');
  }

  private formatDate(value: Date | string | undefined): string {
    if (!value) {
      return '-';
    }
    return new Date(value).toLocaleDateString('pt-BR');
  }

  private escapeHtml(value: string): string {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
