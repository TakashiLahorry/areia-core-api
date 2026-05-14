import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { Public } from '@/auth/decorators/public.decorator';
import { LicenseProviderProxyService } from './license-provider-proxy.service';
import { Transform } from 'class-transformer';
import { IsString, MinLength } from 'class-validator';

class ValidateLicenseQueryDto {
  @Transform(({ value }) => String(value ?? '').replace(/\D/g, ''))
  @IsString()
  @MinLength(5)
  document!: string;
}

class ActivateLicenseBodyDto {
  @IsString()
  @MinLength(4)
  activationCode!: string;

  @Transform(({ value }) => String(value ?? '').replace(/\D/g, ''))
  @IsString()
  @MinLength(5)
  document!: string;
}

@Controller('license/public')
export class LicensePublicController {
  constructor(private readonly licenseProvider: LicenseProviderProxyService) {}

  @Public()
  @Get('validate')
  async validate(@Query() query: ValidateLicenseQueryDto) {
    const envelope = await this.licenseProvider.validateLicense(query.document);
    return envelope;
  }

  @Public()
  @Post('activate')
  async activate(@Body() body: ActivateLicenseBodyDto) {
    const envelope = await this.licenseProvider.activateLicense({
      activationCode: body.activationCode.trim().toUpperCase(),
      document: body.document.trim(),
    });
    return envelope;
  }
}
