import { Injectable, NotFoundException } from '@nestjs/common'
import { and, desc, eq } from 'drizzle-orm'
import { db } from '../../database/database'
import { conflictOn } from '../../database/errors'
import { pesees } from '../../database/schema'
import type { PeseeDto } from './animaux.dto'
import { ChatsService } from './chats.service'

const columns = {
    id: pesees.id,
    date: pesees.date,
    weight: pesees.weight,
}

const inChat = (chatId: number, id: number) =>
    and(eq(pesees.chatId, chatId), eq(pesees.id, id))

@Injectable()
export class PeseesService {
    constructor(private readonly chatsService: ChatsService) {}

    list(chatId: number) {
        return db
            .select(columns)
            .from(pesees)
            .where(eq(pesees.chatId, chatId))
            .orderBy(desc(pesees.date))
    }

    async create(chatId: number, item: PeseeDto) {
        await this.chatsService.assertExists(chatId)

        const [created] = await db
            .insert(pesees)
            .values({ ...item, chatId })
            .returning(columns)
            .catch(conflictOn('unique', 'Il y a déjà une pesée à cette date'))

        return created
    }

    async update(chatId: number, id: number, item: PeseeDto) {
        const [updated] = await db
            .update(pesees)
            .set(item)
            .where(inChat(chatId, id))
            .returning(columns)
            .catch(conflictOn('unique', 'Il y a déjà une pesée à cette date'))

        if (!updated) throw new NotFoundException('Pesée introuvable')

        return updated
    }

    async remove(chatId: number, id: number): Promise<void> {
        const deleted = await db
            .delete(pesees)
            .where(inChat(chatId, id))
            .returning({ id: pesees.id })

        if (!deleted.length) throw new NotFoundException('Pesée introuvable')
    }
}
