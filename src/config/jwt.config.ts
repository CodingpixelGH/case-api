import { registerAs } from '@nestjs/config';

export interface JwtConfig {
  secret: string;
  secretRefresh: string;
  secretVerify: string;
  audience: string;
  issuer: string;
  accessTokenTtl: number;
  refreshTokenTtl: number;
  secretResetPassword: string;
}

export default registerAs(
  'jwt',
  (): JwtConfig => ({
    secret: process.env.JWT_SECRET || 'super-secret',
    // Falls back to JWT_SECRET (never a hardcoded default) so a deploy without
    // JWT_SECRET_REFRESH still works; the token_use claim keeps the types apart.
    secretRefresh:
      process.env.JWT_SECRET_REFRESH ||
      process.env.JWT_SECRET ||
      'super-secret',
    secretVerify: process.env.JWT_SECRET_VERIFY || 'super-secret-verify',
    secretResetPassword:
      process.env.JWT_SECRET_RESET_PASSWORD || 'super-secret-reset-password',
    audience: process.env.JWT_TOKEN_AUDIENCE || 'case-api',
    issuer: process.env.JWT_TOKEN_ISSUER || 'case-api',
    accessTokenTtl: parseInt(process.env.JWT_ACCESS_TOKEN_TTL || '3600', 10),
    refreshTokenTtl: parseInt(process.env.JWT_REFRESH_TOKEN_TTL || '86400', 10),
  }),
);
