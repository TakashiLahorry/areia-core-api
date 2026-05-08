import { Controller, Get, HttpStatus, Param, Res } from '@nestjs/common';
import type { Response } from 'express';
import { DocumentsService } from './documents.service';

@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Get('orders/:orderId/pedido')
  async pedidoPdf(@Param('orderId') orderId: string, @Res() res: Response) {
    const { buffer, filename } = await this.documentsService.getPedidoPdf(orderId);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': buffer.length,
    });

    res.status(HttpStatus.OK).send(buffer);
  }

  @Get('orders/:orderId/recebimento')
  async recebimentoPdf(@Param('orderId') orderId: string, @Res() res: Response) {
    const { buffer, filename } = await this.documentsService.getRecebimentoPdf(orderId);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': buffer.length,
    });

    res.status(HttpStatus.OK).send(buffer);
  }

  @Get('installments/:installmentId/recebimento')
  async installmentReceiptPdf(@Param('installmentId') installmentId: string, @Res() res: Response) {
    console.log(installmentId)
    const { buffer, filename } = await this.documentsService.getInstallmentReceiptPdf(installmentId);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': buffer.length,
    });

    res.status(HttpStatus.OK).send(buffer);
  }
}
