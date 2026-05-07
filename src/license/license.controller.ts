import { Body, Controller, Get, HttpStatus, Param, Post } from '@nestjs/common';
import { LicenseService } from './license.service';
import { CreateLicenseDto } from './dto/create-license.dto';

@Controller('license')
export class LicenseController {
  constructor(private readonly licenseService: LicenseService) { }

  @Post(':id')
  async upsert(
    @Param('id') id: string,
    @Body() createLicenseDto: CreateLicenseDto,
  ) {
    const license = await this.licenseService.upsert(id, createLicenseDto);

    return {
      status: 'SUCCESS',
      code: HttpStatus.CREATED,
      message: 'License upserted successfully',
      data: license,
    };
  }

  @Get(':id')
  async findById(@Param('id') id: string) {
    const license = await this.licenseService.findByTenant(id);

    return {
      status: 'SUCCESS',
      code: HttpStatus.CREATED,
      message: 'License retrieved successfully',
      data: license,
    };
  }
}
