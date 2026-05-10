import { Controller, Get } from '@nestjs/common';
import { Public } from './auth/decorators/public.decorator';

@Controller()
export class AppController {
  @Public()
  @Get('/ping')
  getPing() {
    return {
      status: 'Working',
      service: 'API',
      uptime: process.uptime(),
      version: process.env.npm_package_version,
      environment: process.env.NODE_ENV,
      timestamp: new Date().toISOString(),
    };
  }
}