import { Injectable, NotFoundException } from '@nestjs/common'
import { and, asc, eq } from 'drizzle-orm'
import { db } from '../../database/database'
import { rendezVous } from '../../database/schema'
import type { RendezVousDto } from './animaux.dto'
import { ChatsService } from './chats.service'

const columns = {
    id: rendezVous.id,
    reason: rendezVous.reason,
    date: rendezVous.date,
    time: rendezVous.time,
    vet: rendezVous.vet,
    address: rendezVous.address,
    notes: rendezVous.notes,
}

const inChat = (chatId: number, id: number) =>
    and(eq(rendezVous.chatId, chatId), eq(rendezVous.id, id))

@Injectable()
export class RendezVousService {
    constructor(private readonly chatsService: ChatsService) {}

    list(chatId: number) {
        return db
            .select(columns)
            .from(rendezVous)
            .where(eq(rendezVous.chatId, chatId))
            .orderBy(asc(rendezVous.date), asc(rendezVous.time))
    }

    async create(chatId: number, item: RendezVousDto) {
        await this.chatsService.assertExists(chatId)

        const [created] = await db
            .insert(rendezVous)
            .values({ ...item, chatId })
            .returning(columns)

        return created
    }

    async update(chatId: number, id: number, item: RendezVousDto) {
        const [updated] = await db
            .update(rendezVous)
            .set(item)
            .where(inChat(chatId, id))
            .returning(columns)

        if (!updated) throw new NotFoundException('Rendez-vous introuvable')

        return updated
    }

    async remove(chatId: number, id: number): Promise<void> {
        const deleted = await db
            .delete(rendezVous)
            .where(inChat(chatId, id))
            .returning({ id: rendezVous.id })

        if (!deleted.length)
            throw new NotFoundException('Rendez-vous introuvable')
    }
}
