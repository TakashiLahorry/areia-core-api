import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateLicenseDto } from './dto/create-license.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { License } from './entities/license.entity';
import { Repository } from 'typeorm';
import { Tenant } from '@/tenants/entities/tenant.entity';
import {
  getEffectiveExpirationDate,
  isPastExpirationCalendarDay,
  LicenseResponse,
  toLicenseResponse,
} from './license-calendar.util';

@Injectable()
export class LicenseService {
  constructor(
    @InjectRepository(License)
    private readonly licenseRepository: Repository<License>,

    @InjectRepository(Tenant)
    private readonly tenantRepository: Repository<Tenant>,
  ) { }

  async upsert(
    tenantId: string,
    createLicenseDto: CreateLicenseDto,
  ) {
    const tenant = await this.tenantRepository.findOne({
      where: { id: tenantId },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    const existingLicense = await this.licenseRepository.findOne({
      where: {
        tenant: {
          id: tenantId,
        },
      },
      relations: ['tenant'],
    });

    if (existingLicense) {
      const updatedLicense = this.licenseRepository.merge(
        existingLicense,
        createLicenseDto,
      );

      const saved = await this.licenseRepository.save(updatedLicense);
      return toLicenseResponse(saved);
    }

    const license = this.licenseRepository.create({
      ...createLicenseDto,
      tenant,
    });

    const saved = await this.licenseRepository.save(license);
    return toLicenseResponse(saved);
  }

  async findByTenant(tenantId: string): Promise<LicenseResponse> {
    const tenant = await this.tenantRepository.findOne({
      where: { id: tenantId },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    const license = await this.licenseRepository.findOne({
      where: {
        tenant: {
          id: tenantId,
        },
      },
    });

    if (!license) {
      throw new NotFoundException('License not found');
    }

    return toLicenseResponse(license);
  }

  /**
   * Desativa licenças cuja data efetiva de expiração (com extraDays) já passou (por dia de calendário UTC).
   */
  async deactivateExpiredLicenses(): Promise<{ updated: number }> {
    const licenses = await this.licenseRepository.find({
      where: { active: true },
    });

    const now = new Date();
    let updated = 0;

    for (const lic of licenses) {
      const effective = getEffectiveExpirationDate(lic);
      if (isPastExpirationCalendarDay(effective, now)) {
        lic.active = false;
        await this.licenseRepository.save(lic);
        updated += 1;
      }
    }

    return { updated };
  }
}
