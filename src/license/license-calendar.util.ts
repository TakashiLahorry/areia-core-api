import { License } from './entities/license.entity';

/** Data de término considerando `extraDays` somados em dias de calendário (UTC). */
export function getEffectiveExpirationDate(license: {
  expirationDate: Date;
  extraDays?: number | null;
}): Date {
  const base = new Date(license.expirationDate);
  const extra = license.extraDays ?? 0;
  if (extra <= 0) {
    return base;
  }
  const d = new Date(base.getTime());
  d.setUTCDate(d.getUTCDate() + extra);
  return d;
}

function utcDayStart(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Dias de calendário completos entre "hoje" (UTC) e a data efetiva de expiração (UTC).
 * A cada virada de dia UTC, o valor reduz em 1 em relação ao dia anterior.
 */
export function getCalendarDaysRemaining(
  effectiveExpiration: Date,
  now: Date = new Date(),
): number {
  const end = utcDayStart(effectiveExpiration);
  const start = utcDayStart(now);
  return Math.max(0, Math.round((end - start) / 86400000));
}

/** Primeiro instante em que a licença deve ser considerada expirada (dia seguinte ao último dia válido, UTC). */
export function isPastExpirationCalendarDay(
  effectiveExpiration: Date,
  now: Date = new Date(),
): boolean {
  return utcDayStart(now) > utcDayStart(effectiveExpiration);
}

export type LicenseResponse = {
  id: string;
  licenseType: string;
  activationUsed: boolean;
  features: License['features'];
  startDate: Date;
  expirationDate: Date;
  extraDays: number;
  activatedAt: Date | null;
  active: boolean;
  daysRemaining: number;
  effectiveExpirationDate: Date;
};

export function toLicenseResponse(license: License, now: Date = new Date()): LicenseResponse {
  const effective = getEffectiveExpirationDate(license);
  return {
    id: license.id,
    licenseType: license.licenseType,
    activationUsed: license.activationUsed,
    features: license.features,
    startDate: license.startDate,
    expirationDate: license.expirationDate,
    extraDays: license.extraDays ?? 0,
    activatedAt: license.activatedAt,
    active: license.active,
    effectiveExpirationDate: effective,
    daysRemaining: getCalendarDaysRemaining(effective, now),
  };
}
