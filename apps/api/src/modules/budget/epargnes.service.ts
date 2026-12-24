import { Injectable, NotFoundException } from '@nestjs/common'
import { and, asc, eq, sql } from 'drizzle-orm'
import { db } from '../../database/database'
import { epargnes, transactions } from '../../database/schema'
import type { EpargneDto } from './budget.dto'
import { PeriodsService } from './periods.service'

const columns = {
    id: epargnes.id,
    name: epargnes.name,
    goal: epargnes.goal,
    amount: epargnes.amount,
    day: epargnes.day,
}

const owned = (userId: string, id: number) =>
    and(eq(epargnes.userId, userId), eq(epargnes.id, id))

@Injectable()
export class EpargnesService {
    constructor(private readonly periodsService: PeriodsService) {}

    async list(userId: string) {
        await this.periodsService.generateDue(userId)

        return db
            .select({
                ...columns,
                saved: sql<number>`coalesce(sum(${transactions.amount}), 0)::int`,
            })
            .from(epargnes)
            .leftJoin(transactions, eq(transactions.epargneId, epargnes.id))
            .where(eq(epargnes.userId, userId))
            .groupBy(epargnes.id)
            .orderBy(asc(epargnes.name))
    }

    async create(userId: string, item: EpargneDto) {
        const generatedPeriod =
            await this.periodsService.getPreviousMonth(userId)

        const [created] = await db
            .insert(epargnes)
            .values({ ...item, userId, generatedPeriod })
            .returning(columns)

        return created
    }

    async update(userId: string, id: number, item: EpargneDto) {
        const [updated] = await db
            .update(epargnes)
            .set(item)
            .where(owned(userId, id))
            .returning(columns)

        if (!updated) throw new NotFoundException('Épargne introuvable')

        return updated
    }

    async remove(userId: string, id: number): Promise<void> {
        const deleted = await db
            .delete(epargnes)
            .where(owned(userId, id))
            .returning({ id: epargnes.id })

        if (!deleted.length) {
            throw new NotFoundException('Épargne introuvable')
        }
    }
}
