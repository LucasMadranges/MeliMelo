import { Injectable } from '@nestjs/common'
import { between, eq } from 'drizzle-orm'
import { db } from '../../database/database'
import {
    calendrierSettings,
    chats,
    personnes,
    plats,
    rendezVous,
    repas,
} from '../../database/schema'
import { getBirthday } from '../anniversaires/birthday'
import type { Autre, AutresSettings } from './calendrier.type'

const defaults: AutresSettings = {
    anniversaires: true,
    chats: true,
    repas: false,
}

// Ce qui vient de Méli Mélo, sans être envoyé à iCloud
@Injectable()
export class AutresService {
    async getSettings(userId: string): Promise<AutresSettings> {
        const [settings] = await db
            .select({
                anniversaires: calendrierSettings.anniversaires,
                chats: calendrierSettings.chats,
                repas: calendrierSettings.repas,
            })
            .from(calendrierSettings)
            .where(eq(calendrierSettings.userId, userId))

        return settings ?? defaults
    }

    async list(userId: string, from: string, to: string): Promise<Autre[]> {
        const settings = await this.getSettings(userId)
        const lists = await Promise.all([
            settings.anniversaires ? this.listBirthdays(from, to) : [],
            settings.chats ? this.listRendezVous(from, to) : [],
            settings.repas ? this.listRepas(from, to) : [],
        ])

        return lists.flat().sort((a, b) => a.date.localeCompare(b.date))
    }

    private async listBirthdays(from: string, to: string): Promise<Autre[]> {
        const years = new Set(
            [from, to].map((date) => Number(date.slice(0, 4)))
        )
        const list = await db.select().from(personnes)

        return list.flatMap((personne) =>
            [...years]
                .map((year) => getBirthday(personne, year))
                .filter((date) => date >= from && date <= to)
                .map((date) => ({
                    kind: 'anniversaire' as const,
                    title: personne.name,
                    date,
                    time: null,
                    moment: null,
                    path: `/anniversaires/${personne.id}`,
                }))
        )
    }

    private async listRendezVous(from: string, to: string): Promise<Autre[]> {
        const list = await db
            .select({
                reason: rendezVous.reason,
                date: rendezVous.date,
                time: rendezVous.time,
                chatId: chats.id,
                chat: chats.name,
            })
            .from(rendezVous)
            .innerJoin(chats, eq(chats.id, rendezVous.chatId))
            .where(between(rendezVous.date, from, to))

        return list.map(({ reason, date, time, chatId, chat }) => ({
            kind: 'chat',
            title: `${reason} · ${chat}`,
            date,
            time,
            moment: null,
            path: `/animaux/${chatId}/rendez-vous`,
        }))
    }

    private async listRepas(from: string, to: string): Promise<Autre[]> {
        const list = await db
            .select({
                date: repas.date,
                moment: repas.moment,
                platId: plats.id,
                name: plats.name,
            })
            .from(repas)
            .innerJoin(plats, eq(plats.id, repas.platId))
            .where(between(repas.date, from, to))

        return list.map(({ date, moment, platId, name }) => ({
            kind: 'repas',
            title: name,
            date,
            time: null,
            moment,
            path: `/recettes/plats/${platId}`,
        }))
    }
}
