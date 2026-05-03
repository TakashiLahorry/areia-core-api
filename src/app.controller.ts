import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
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