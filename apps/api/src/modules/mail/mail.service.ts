import { Injectable } from '@nestjs/common'
import { createTransport } from 'nodemailer'
import { resolve } from 'node:path'
import type { Mail } from './layout'

const TIMEOUT = 10_000

const logo = (name: string) => ({
    filename: `${name}.png`,
    path: resolve(process.cwd(), `assets/${name}.png`),
    cid: name,
})

// Mailpit en développement, Mailjet en production : seul le .env change
@Injectable()
export class MailService {
    private readonly transport = createTransport({
        host: process.env.SMTP_HOST ?? '127.0.0.1',
        port: Number(process.env.SMTP_PORT ?? 1025),
        // Avec un identifiant, la connexion doit être chiffrée
        requireTLS: !!process.env.SMTP_USER,
        auth: process.env.SMTP_USER
            ? {
                  user: process.env.SMTP_USER,
                  pass: process.env.SMTP_PASSWORD,
              }
            : undefined,
        connectionTimeout: TIMEOUT,
        greetingTimeout: TIMEOUT,
        socketTimeout: TIMEOUT,
    })

    async send(to: string, mail: Mail): Promise<void> {
        await this.transport.sendMail({
            from: process.env.MAIL_FROM ?? 'Méli Mélo <bonjour@melimelo.test>',
            to,
            ...mail,
            attachments: [logo('logo-horizontal'), logo('logo')],
        })
    }
}
