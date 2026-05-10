import { Injectable, InternalServerErrorException } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
    async sendPasswordRecoveryEmail(params: {
        to: string;
        name: string;
        accessCode: string;
        recoveryCode: string;
        expiresInMinutes: number;
    }) {
        const { transporter, fromAddress } = this.createTransport();
        const subject = 'Recuperacao de senha - Areia';
        const html = this.buildPasswordRecoveryTemplate(params);

        await transporter.sendMail({
            from: fromAddress,
            to: params.to,
            subject,
            html,
        });
    }

    async sendStoreUserInviteEmail(params: {
        to: string;
        name: string;
        accessCode: string;
        temporaryPassword: string;
        storeName: string;
    }) {
        const { transporter, fromAddress } = this.createTransport();
        const subject = `Acesso ao painel - ${params.storeName}`;
        const html = this.buildStoreUserInviteTemplate(params);

        await transporter.sendMail({
            from: fromAddress,
            to: params.to,
            subject,
            html,
        });
    }

    buildStoreUserInviteTemplate(params: {
        name: string;
        accessCode: string;
        temporaryPassword: string;
        storeName: string;
    }) {
        return `
      <div style="font-family: Arial, sans-serif; color: #222;">
        <h2>Bem-vindo ao painel</h2>
        <p>Ola, ${params.name}.</p>
        <p>Voce recebeu acesso ao painel administrativo da loja <strong>${params.storeName}</strong>.</p>
        <p><strong>Codigo de acesso:</strong> ${params.accessCode}</p>
        <p><strong>Senha provisoria:</strong> ${params.temporaryPassword}</p>
        <p>Por seguranca, altere sua senha apos o primeiro login.</p>
      </div>
    `;
    }

    buildPasswordRecoveryTemplate(params: {
        name: string;
        accessCode: string;
        recoveryCode: string;
        expiresInMinutes: number;
    }) {
        return `
      <div style="font-family: Arial, sans-serif; color: #222;">
        <h2>Recuperacao de senha</h2>
        <p>Ola, ${params.name}.</p>
        <p>Recebemos uma solicitacao de recuperacao de senha para o acesso <strong>${params.accessCode}</strong>.</p>
        <p>Use este codigo para confirmar a troca da senha:</p>
        <p style="font-size: 24px; font-weight: bold; letter-spacing: 2px;">${params.recoveryCode}</p>
        <p>Este codigo expira em ${params.expiresInMinutes} minutos.</p>
      </div>
    `;
    }

    private createTransport() {
        const host = process.env.MAIL_HOST;
        const port = Number(process.env.MAIL_PORT ?? 587);
        const secure = String(process.env.MAIL_SECURE ?? 'false') === 'true';
        const user = process.env.MAIL_USER;
        const pass = process.env.MAIL_PASSWORD;

        if (!host || !user || !pass) {
            throw new InternalServerErrorException('MAIL_HOST, MAIL_USER and MAIL_PASS must be set in environment variables');
        }

        return {
            fromAddress: process.env.MAIL_FROM ?? user,
            transporter: nodemailer.createTransport({
                host,
                port,
                secure,
                auth: { user, pass },
            }),
        };
    }
}
