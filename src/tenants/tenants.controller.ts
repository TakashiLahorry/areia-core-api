import { Controller, Get, Post, Body, Patch, Param, Delete, HttpStatus, UseGuards } from '@nestjs/common';
import { TenantsService } from './tenants.service';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { LicenseCoreServiceGuard } from '@/auth/guards/license-core-service.guard';
import { Public } from '@/auth/decorators/public.decorator';

@Controller('tenants')
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) { }

  /** @Public + guard: evita JWT global, mas exige LICENSE_CORE_SERVICE_SECRET (license-api). */
  @Public()
  @UseGuards(LicenseCoreServiceGuard)
  @Post()
  async create(@Body() createTenantDto: CreateTenantDto) {
    const tenant = await this.tenantsService.create(createTenantDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.CREATED,
      message: "Account created successfully",
      data: tenant,
    };
  }

  @Get()
  async findAll() {
    const tenants = await this.tenantsService.findAll();

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: `Accounts found: ${tenants.length}`,
      data: tenants,
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const tenant = await this.tenantsService.findOne(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Account found successfully",
      data: tenant,
    };
  }

  @Public()
  @UseGuards(LicenseCoreServiceGuard)
  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateTenantDto: UpdateTenantDto) {
    const tenant = await this.tenantsService.update(id, updateTenantDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Account updated successfully",
      data: tenant,
    };
  }

  @Public()
  @UseGuards(LicenseCoreServiceGuard)
  @Patch('document/:document')
  async updateByDocument(@Param('document') document: string, @Body() updateTenantDto: UpdateTenantDto) {
    const tenant = await this.tenantsService.updateByDocument(document, updateTenantDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Account updated successfully",
      data: tenant,
    };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.tenantsService.remove(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Account removed successfully",
    };
  }
}
