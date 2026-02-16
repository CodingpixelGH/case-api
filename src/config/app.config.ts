import { registerAs } from '@nestjs/config';

export interface AppConfig {
  baseUrl: string;
}

export default registerAs(
  'app',
  (): AppConfig => ({
    baseUrl: process.env.APP_BASE_URL || '',
  }),
);
