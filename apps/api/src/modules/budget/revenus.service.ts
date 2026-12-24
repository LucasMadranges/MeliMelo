import { Injectable, NotFoundException } from '@nestjs/common'
import { and, asc, eq } from 'drizzle-orm'
import { db } from '../../database/database'
import { revenus } from '../../database/schema'
import type { RevenuDto } from './budget.dto'
import { PeriodsService } from './periods.service'

const columns = {
    id: revenus.id,
    name: revenus.name,
    amount: revenus.amount,
    day: revenus.day,
}

const owned = (userId: string, id: number) =>
    and(eq(revenus.userId, userId), eq(revenus.id, id))

@Injectable()
export class RevenusService {
    constructor(private readonly periodsService: PeriodsService) {}

    list(userId: string) {
        return db
            .select(columns)
            .from(revenus)
            .where(eq(revenus.userId, userId))
            .orderBy(asc(revenus.day))
    }

    async create(userId: string, item: RevenuDto) {
        const generatedPeriod =
            await this.periodsService.getPreviousMonth(userId)

        const [created] = await db
            .insert(revenus)
            .values({ ...item, userId, generatedPeriod })
            .returning(columns)

        return created
    }

    async update(userId: string, id: number, item: RevenuDto) {
        const [updated] = await db
            .update(revenus)
            .set(item)
            .where(owned(userId, id))
            .returning(columns)

        if (!updated) throw new NotFoundException('Revenu introuvable')

        return updated
    }

    async remove(userId: string, id: number): Promise<void> {
        const deleted = await db
            .delete(revenus)
            .where(owned(userId, id))
            .returning({ id: revenus.id })

        if (!deleted.length) {
            throw new NotFoundException('Revenu introuvable')
        }
    }
}
