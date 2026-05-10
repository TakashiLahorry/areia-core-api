import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { LicenseService } from './license.service';

@Injectable()
export class LicenseCronService {
  private readonly logger = new Logger(LicenseCronService.name);

  constructor(private readonly licenseService: LicenseService) {}

  /** Valida e desativa licenças expiradas uma vez por dia (meia-noite no fuso do servidor). */
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async handleLicenseExpiry(): Promise<void> {
    try {
      const { updated } = await this.licenseService.deactivateExpiredLicenses();
      if (updated > 0) {
        this.logger.log(`Licenças desativadas por expiração: ${updated}`);
      }
    } catch (err) {
      this.logger.error('Falha no cron de licenças', err instanceof Error ? err.stack : err);
    }
  }
}
