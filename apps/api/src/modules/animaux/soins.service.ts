import { Injectable, NotFoundException } from '@nestjs/common'
import { and, asc, eq } from 'drizzle-orm'
import { db } from '../../database/database'
import { soins } from '../../database/schema'
import type { SoinDto } from './animaux.dto'
import { ChatsService } from './chats.service'
import { shiftMonth, toDate } from '../budget/period'

const columns = {
    id: soins.id,
    kind: soins.kind,
    name: soins.name,
    date: soins.date,
    repeatMonths: soins.repeatMonths,
    done: soins.done,
}

const addMonths = (date: string, months: number) =>
    toDate(shiftMonth(date.slice(0, 7), months), Number(date.slice(8)))

const inChat = (chatId: number, id: number) =>
    and(eq(soins.chatId, chatId), eq(soins.id, id))

@Injectable()
export class SoinsService {
    constructor(private readonly chatsService: ChatsService) {}

    list(chatId: number) {
        return db
            .select(columns)
            .from(soins)
            .where(eq(soins.chatId, chatId))
            .orderBy(asc(soins.date), asc(soins.id))
    }

    async create(chatId: number, item: SoinDto) {
        await this.chatsService.assertExists(chatId)

        const [created] = await db
            .insert(soins)
            .values({ ...item, chatId })
            .returning(columns)

        return created
    }

    async update(chatId: number, id: number, item: SoinDto) {
        const [updated] = await db
            .update(soins)
            .set(item)
            .where(inChat(chatId, id))
            .returning(columns)

        if (!updated) throw new NotFoundException('Soin introuvable')

        return updated
    }

    async remove(chatId: number, id: number): Promise<void> {
        const deleted = await db
            .delete(soins)
            .where(inChat(chatId, id))
            .returning({ id: soins.id })

        if (!deleted.length) throw new NotFoundException('Soin introuvable')
    }

    // Le suivant est prévu à partir du jour où le soin a été fait
    markDone(chatId: number, id: number, date: string) {
        return db.transaction(async (transaction) => {
            const [soin] = await transaction
                .update(soins)
                .set({ date, done: true })
                .where(and(inChat(chatId, id), eq(soins.done, false)))
                .returning(columns)

            if (!soin) throw new NotFoundException('Soin introuvable')

            if (soin.repeatMonths) {
                await transaction.insert(soins).values({
                    chatId,
                    kind: soin.kind,
                    name: soin.name,
                    date: addMonths(date, soin.repeatMonths),
                    repeatMonths: soin.repeatMonths,
                })
            }

            return soin
        })
    }
}
