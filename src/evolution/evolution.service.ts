import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

export type EvolutionTextPayload = { number: string; text: string };

export type EvolutionMediaPayload = {
  number: string;
  mediatype: 'image' | 'document' | 'video' | 'audio';
  mimetype: string;
  media: string;
  fileName?: string;
  caption?: string;
};

export type CreateInstancePayload = {
  instanceName: string;
  integration: string;
  qrcode: boolean;
  number: string;
};

@Injectable()
export class EvolutionService {
  private readonly client: AxiosInstance | null;

  constructor(private readonly config: ConfigService) {
    const baseURL = this.config.get<string>('EVOLUTION_API_URL')?.replace(/\/$/, '');
    const apiKey = this.config.get<string>('EVOLUTION_API_KEY');
    if (!baseURL || !apiKey) {
      this.client = null;
      return;
    }
    this.client = axios.create({
      baseURL,
      headers: {
        'Content-Type': 'application/json',
        apikey: apiKey,
      },
    });
  }

  private requireClient(): AxiosInstance {
    if (!this.client) {
      throw new ServiceUnavailableException('Evolution API is not configured on the server');
    }
    return this.client;
  }

  async createInstance(body: CreateInstancePayload): Promise<unknown> {
    const c = this.requireClient();
    const { data } = await c.post('/instance/create', body);
    return data;
  }

  async connectInstance(instanceName: string): Promise<unknown> {
    const c = this.requireClient();
    const { data } = await c.get(`/instance/connect/${encodeURIComponent(instanceName)}`);
    return data;
  }

  async restartInstance(instanceName: string): Promise<unknown> {
    const c = this.requireClient();
    const { data } = await c.post(`/instance/restart/${encodeURIComponent(instanceName)}`);
    return data;
  }

  async deleteInstance(instanceName: string): Promise<unknown> {
    const c = this.requireClient();
    const { data } = await c.delete(`/instance/delete/${encodeURIComponent(instanceName)}`);
    return data;
  }

  async getConnectionState(instanceName: string): Promise<unknown> {
    const c = this.requireClient();
    const { data } = await c.get(`/instance/connectionState/${encodeURIComponent(instanceName)}`);
    return data;
  }

  async sendText(instanceName: string, body: EvolutionTextPayload): Promise<unknown> {
    const c = this.requireClient();
    const { data } = await c.post(`/message/sendText/${encodeURIComponent(instanceName)}`, body);
    return data;
  }

  async sendMedia(instanceName: string, body: EvolutionMediaPayload): Promise<unknown> {
    const c = this.requireClient();
    const { data } = await c.post(`/message/sendMedia/${encodeURIComponent(instanceName)}`, body);
    return data;
  }

  getSupportInstanceId(): string | undefined {
    return this.config.get<string>('SUPPORT_EVOLUTION_INSTANCE_ID')?.trim() || undefined;
  }

  getSalesInstanceId(): string | undefined {
    return this.config.get<string>('SALES_EVOLUTION_INSTANCE_ID')?.trim() || undefined;
  }

  getSupportWhatsappDigits(): string | undefined {
    const d = this.config.get<string>('SUPPORT_WHATSAPP_NUMBER')?.replace(/\D/g, '');
    return d?.length ? d : undefined;
  }

  getSalesWhatsappDigits(): string | undefined {
    const d = this.config.get<string>('SALES_WHATSAPP_NUMBER')?.replace(/\D/g, '');
    return d?.length ? d : undefined;
  }
}
