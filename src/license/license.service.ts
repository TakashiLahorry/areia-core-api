import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateLicenseDto } from './dto/create-license.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { License } from './entities/license.entity';
import { Repository } from 'typeorm';
import { Tenant } from '@/tenants/entities/tenant.entity';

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

      return this.licenseRepository.save(updatedLicense);
    }

    const license = this.licenseRepository.create({
      ...createLicenseDto,
      tenant,
    });

    return this.licenseRepository.save(license);
  }

  async findByTenant(tenantId: string) {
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

    if (license) {
      throw new NotFoundException('License not found');
    }

    return license;
  }
}
