import { Injectable, OnModuleDestroy } from '@nestjs/common';
import puppeteer, { Browser, PDFOptions } from 'puppeteer';
import type { PdfPrintLayout } from './types/print-layout';

@Injectable()
export class PdfRendererService implements OnModuleDestroy {
  private browser: Browser | null = null;

  private async getBrowser(): Promise<Browser> {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: true,
        executablePath: process.env.PUPPETEER_EXECUTABLE_PATH,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
        ],
      });
    }

    return this.browser;
  }

  async htmlToPdf(html: string, layout: PdfPrintLayout = 'a4'): Promise<Buffer> {
    const browser = await this.getBrowser();
    const page = await browser.newPage();

    try {
      await page.setContent(html, {
        waitUntil: 'domcontentloaded',
        timeout: 45_000,
      });

      await page
        .evaluate(() => document.fonts.ready)
        .catch(() => undefined);

      const pdfOptions = await this.buildPdfOptions(page, layout);
      const pdf = await page.pdf(pdfOptions);

      return Buffer.from(pdf);
    } finally {
      await page.close();
    }
  }

  private async buildPdfOptions(
    page: Awaited<ReturnType<Browser['newPage']>>,
    layout: PdfPrintLayout,
  ): Promise<PDFOptions> {
    if (layout === 'thermal80') {
      const heightPx = await page.evaluate(() => {
        const body = document.body;
        const html = document.documentElement;
        return Math.ceil(
          Math.max(
            body.scrollHeight,
            body.offsetHeight,
            html.clientHeight,
            html.scrollHeight,
            html.offsetHeight,
          ),
        );
      });
      const heightMm = Math.max(40, Math.ceil((heightPx / 96) * 25.4) + 4);

      return {
        width: '80mm',
        height: `${heightMm}mm`,
        printBackground: true,
        preferCSSPageSize: true,
        margin: { top: '2mm', right: '2mm', bottom: '2mm', left: '2mm' },
      };
    }

    return {
      format: 'A4',
      printBackground: true,
      margin: {
        top: '18px',
        right: '22px',
        bottom: '18px',
        left: '22px',
      },
    };
  }

  async onModuleDestroy(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}
