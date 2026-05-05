import { IsString } from "class-validator";

export class ThemeColorsDto {
    @IsString()
    background: string;

    @IsString()
    foreground: string;

    @IsString()
    card: string;

    @IsString()
    cardForeground: string;

    @IsString()
    popover: string;

    @IsString()
    popoverForeground: string;

    @IsString()
    primary: string;

    @IsString()
    primaryForeground: string;

    @IsString()
    secondary: string;

    @IsString()
    secondaryForeground: string;

    @IsString()
    muted: string;

    @IsString()
    mutedForeground: string;

    @IsString()
    accent: string;

    @IsString()
    accentForeground: string;

    @IsString()
    destructive: string;

    @IsString()
    destructiveForeground: string;

    @IsString()
    success: string;

    @IsString()
    warning: string;

    @IsString()
    border: string;

    @IsString()
    input: string;

    @IsString()
    ring: string;

    @IsString()
    sidebarBackground: string;

    @IsString()
    sidebarForeground: string;

    @IsString()
    sidebarPrimary: string;

    @IsString()
    sidebarPrimaryForeground: string;

    @IsString()
    sidebarAccent: string;

    @IsString()
    sidebarAccentForeground: string;

    @IsString()
    sidebarBorder: string;
}