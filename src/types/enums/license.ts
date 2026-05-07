export enum LicenseType {
    TRIAL = "trial",
    DEFAULT = "default",
    BUSINESS = "business",
    PREMIUM = "premium",
}

export const LICENSE_CONFIG: Record<LicenseType, { durationDays: number }> = {
    [LicenseType.TRIAL]: { durationDays: 7, },
    [LicenseType.DEFAULT]: { durationDays: 30 },
    [LicenseType.BUSINESS]: { durationDays: 60 },
    [LicenseType.PREMIUM]: { durationDays: 90 },
};