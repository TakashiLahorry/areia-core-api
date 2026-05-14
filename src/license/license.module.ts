import { Module } from '@nestjs/common';
import { LicenseService } from './license.service';
import { LicenseController } from './license.controller';
import { LicensePublicController } from './license-public.controller';
import { LicenseCronService } from './license-cron.service';
import { LicenseProviderProxyService } from './license-provider-proxy.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { License } from './entities/license.entity';
import { Tenant } from '@/tenants/entities/tenant.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([License, Tenant]),
  ],
  controllers: [LicenseController, LicensePublicController],
  providers: [LicenseService, LicenseCronService, LicenseProviderProxyService],
  exports: [LicenseService],
})
export class LicenseModule { }
