import { Injectable } from '@nestjs/common'
import { eq } from 'drizzle-orm'
import { db } from '../../database/database'
import { budgetSettings } from '../../database/schema'

@Injectable()
export class PeriodsService {
    async getStartDay(userId: string): Promise<number> {
        const [settings] = await db
            .select()
            .from(budgetSettings)
            .where(eq(budgetSettings.userId, userId))

        return settings?.monthStartDay ?? 1
    }

    async setStartDay(userId: string, monthStartDay: number): Promise<void> {
        await db
            .insert(budgetSettings)
            .values({ userId, monthStartDay })
            .onConflictDoUpdate({
                target: budgetSettings.userId,
                set: { monthStartDay },
            })
    }
}
