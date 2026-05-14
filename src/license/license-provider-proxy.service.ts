import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

@Injectable()
export class LicenseProviderProxyService {
  private readonly client: AxiosInstance | null;

  constructor(private readonly config: ConfigService) {
    const baseURL = this.config.get<string>('LICENSE_PROVIDER_URL')?.replace(/\/$/, '');
    if (!baseURL) {
      this.client = null;
      return;
    }
    this.client = axios.create({
      baseURL,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  private requireClient(): AxiosInstance {
    if (!this.client) {
      throw new ServiceUnavailableException('LICENSE_PROVIDER_URL is not configured');
    }
    return this.client;
  }

  async validateLicense(documentNumbersOnly: string): Promise<unknown> {
    const c = this.requireClient();
    const { data } = await c.get('/licenses/public/validate', {
      params: { document: documentNumbersOnly },
    });
    return data;
  }

  async activateLicense(payload: { activationCode: string; document: string }): Promise<unknown> {
    const c = this.requireClient();
    const { data } = await c.post('/licenses/public/activate', payload);
    return data;
  }
}
