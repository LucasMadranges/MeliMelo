import { Injectable } from '@nestjs/common'
import { eq } from 'drizzle-orm'
import { db } from '../../database/database'
import {
    budgetSettings,
    chargesFixes,
    epargnes,
    revenus,
    transactions,
    user,
} from '../../database/schema'
import {
    convertPeriod,
    getOccurrence,
    getPeriodOf,
    getToday,
    shiftMonth,
} from './period'

type Database = Parameters<Parameters<typeof db.transaction>[0]>[0]

const tables = [revenus, chargesFixes, epargnes]

@Injectable()
export class PeriodsService {
    async getStartDay(
        userId: string,
        database: Pick<Database, 'select'> = db
    ): Promise<number> {
        const [settings] = await database
            .select()
            .from(budgetSettings)
            .where(eq(budgetSettings.userId, userId))

        return settings?.monthStartDay ?? 1
    }

    async getPreviousMonth(userId: string): Promise<string> {
        const startDay = await this.getStartDay(userId)

        return shiftMonth(getPeriodOf(getToday(), startDay).month, -1)
    }

    async setStartDay(userId: string, monthStartDay: number): Promise<void> {
        await db.transaction(async (tx) => {
            await this.lock(tx, userId)
            await this.createTransactions(tx, userId)

            const oldStartDay = await this.getStartDay(userId, tx)

            for (const table of tables) {
                const items = await tx
                    .select()
                    .from(table)
                    .where(eq(table.userId, userId))

                for (const { id, day, generatedPeriod } of items) {
                    await tx
                        .update(table)
                        .set({
                            generatedPeriod: convertPeriod(
                                generatedPeriod,
                                day,
                                oldStartDay,
                                monthStartDay
                            ),
                        })
                        .where(eq(table.id, id))
                }
            }

            await tx
                .insert(budgetSettings)
                .values({ userId, monthStartDay })
                .onConflictDoUpdate({
                    target: budgetSettings.userId,
                    set: { monthStartDay },
                })
        })
    }

    // Crée les transactions des revenus, charges fixes et épargnes déjà passés
    async generateDue(userId: string): Promise<void> {
        await db.transaction(async (tx) => {
            await this.lock(tx, userId)
            await this.createTransactions(tx, userId)
        })
    }

    // Deux pages ouvertes en même temps ne créent pas de doublon
    private async lock(tx: Database, userId: string): Promise<void> {
        await tx
            .select({ id: user.id })
            .from(user)
            .where(eq(user.id, userId))
            .for('no key update')
    }

    private async createTransactions(
        tx: Database,
        userId: string
    ): Promise<void> {
        const today = getToday()
        const startDay = await this.getStartDay(userId, tx)
        const current = getPeriodOf(today, startDay).month

        for (const table of tables) {
            const items = await tx
                .select()
                .from(table)
                .where(eq(table.userId, userId))

            for (const item of items) {
                let { generatedPeriod } = item

                while (generatedPeriod < current) {
                    const period = shiftMonth(generatedPeriod, 1)
                    const date = getOccurrence(item, period, startDay)
                    const isDue = date !== null && date <= today

                    if (isDue) {
                        await tx
                            .insert(transactions)
                            .values({ ...toTransaction(item), userId, date })
                    } else if (period === current) {
                        break
                    }

                    generatedPeriod = period
                }

                if (generatedPeriod !== item.generatedPeriod) {
                    await tx
                        .update(table)
                        .set({ generatedPeriod })
                        .where(eq(table.id, item.id))
                }
            }
        }
    }
}

type Item =
    | typeof revenus.$inferSelect
    | typeof chargesFixes.$inferSelect
    | typeof epargnes.$inferSelect

function toTransaction(item: Item) {
    const { name, amount } = item
    const common = { name, amount, recurring: true }

    if ('typeId' in item) {
        return { ...common, kind: 'depense' as const, typeId: item.typeId }
    }

    if ('goal' in item) {
        return { ...common, kind: 'epargne' as const, epargneId: item.id }
    }

    return { ...common, kind: 'revenu' as const }
}
