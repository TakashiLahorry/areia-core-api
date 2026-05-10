import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { timingSafeEqual } from 'crypto';

/**
 * Segredo compartilhado com areia-license-api (header obrigatório).
 * Env: LICENSE_CORE_SERVICE_SECRET — sem fallback em produção.
 */
@Injectable()
export class LicenseCoreServiceGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const expected = this.config.get<string>('LICENSE_CORE_SERVICE_SECRET');
    if (!expected?.trim()) {
      throw new ForbiddenException(
        'LICENSE_CORE_SERVICE_SECRET is not configured on core API',
      );
    }

    const req = context.switchToHttp().getRequest<Request>();
    const header =
      (req.headers['x-license-core-service-secret'] as string | undefined) ??
      (req.headers['x-core-service-secret'] as string | undefined);

    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(String(header ?? '').trim(), 'utf8');
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Invalid license service credentials');
    }
    return true;
  }
}
