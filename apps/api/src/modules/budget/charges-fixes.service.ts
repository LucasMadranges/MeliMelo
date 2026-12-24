import { Injectable, NotFoundException } from '@nestjs/common'
import { and, eq } from 'drizzle-orm'
import { db } from '../../database/database'
import { chargesFixes } from '../../database/schema'
import type { ChargeFixeDto } from './budget.dto'
import { getOccurrence, getPeriodOf, getToday, shiftMonth } from './period'
import { PeriodsService } from './periods.service'
import { TypesService } from './types.service'

const columns = {
    id: chargesFixes.id,
    name: chargesFixes.name,
    amount: chargesFixes.amount,
    typeId: chargesFixes.typeId,
    day: chargesFixes.day,
    month: chargesFixes.month,
}

const owned = (userId: string, id: number) =>
    and(eq(chargesFixes.userId, userId), eq(chargesFixes.id, id))

// Date dans la période en cours, sinon la prochaine pour une charge annuelle
function getNext(
    item: { day: number; month: number | null },
    current: string,
    startDay: number
): { month: string; date: string } {
    for (let offset = 0; ; offset++) {
        const month = shiftMonth(current, offset)
        const date = getOccurrence(item, month, startDay)

        if (date) return { month, date }
    }
}

@Injectable()
export class ChargesFixesService {
    constructor(
        private readonly typesService: TypesService,
        private readonly periodsService: PeriodsService
    ) {}

    async list(userId: string) {
        await this.periodsService.generateDue(userId)

        const startDay = await this.periodsService.getStartDay(userId)
        const { month: current } = getPeriodOf(getToday(), startDay)
        const items = await db
            .select({
                ...columns,
                generatedPeriod: chargesFixes.generatedPeriod,
            })
            .from(chargesFixes)
            .where(eq(chargesFixes.userId, userId))

        return items
            .map(({ generatedPeriod, ...item }) => {
                const { month, date } = getNext(item, current, startDay)

                return {
                    ...item,
                    date,
                    status: generatedPeriod >= month ? 'passee' : 'a-venir',
                }
            })
            .sort((a, b) => a.date.localeCompare(b.date))
    }

    async create(userId: string, item: ChargeFixeDto) {
        await this.typesService.assertOwned(userId, item.typeId)

        const generatedPeriod =
            await this.periodsService.getPreviousMonth(userId)

        const [created] = await db
            .insert(chargesFixes)
            .values({ ...item, userId, generatedPeriod })
            .returning(columns)

        return created
    }

    async update(userId: string, id: number, item: ChargeFixeDto) {
        await this.typesService.assertOwned(userId, item.typeId)

        const [updated] = await db
            .update(chargesFixes)
            .set(item)
            .where(owned(userId, id))
            .returning(columns)

        if (!updated) throw new NotFoundException('Charge fixe introuvable')

        return updated
    }

    async remove(userId: string, id: number): Promise<void> {
        const deleted = await db
            .delete(chargesFixes)
            .where(owned(userId, id))
            .returning({ id: chargesFixes.id })

        if (!deleted.length) {
            throw new NotFoundException('Charge fixe introuvable')
        }
    }
}
