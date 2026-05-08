import { AccountsReceivableInfo } from '@/accounts_receivable_info/entities/accounts_receivable_info.entity';
import { Order } from '@/orders/entities/order.entity';
import { Payment } from '@/payments/entities/payment.entity';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { PdfRendererService } from './pdf-renderer.service';

@Module({
  imports: [TypeOrmModule.forFeature([Order, Payment, AccountsReceivableInfo])],
  controllers: [DocumentsController],
  providers: [DocumentsService, PdfRendererService],
})
export class DocumentsModule {}
