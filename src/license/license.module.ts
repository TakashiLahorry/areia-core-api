import { Module } from '@nestjs/common';
import { LicenseService } from './license.service';
import { LicenseController } from './license.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { License } from './entities/license.entity';
import { Tenant } from '@/tenants/entities/tenant.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([License, Tenant]),
  ],
  controllers: [LicenseController],
  providers: [LicenseService],
})
export class LicenseModule { }
