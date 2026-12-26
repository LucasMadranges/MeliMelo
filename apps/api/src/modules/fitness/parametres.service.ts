import { Injectable } from '@nestjs/common'
import { eq } from 'drizzle-orm'
import { db } from '../../database/database'
import { fitnessSettings } from '../../database/schema'
import type { ParametresFitnessDto } from './fitness.dto'

const columns = {
    weight: fitnessSettings.weight,
    rest: fitnessSettings.rest,
}

@Injectable()
export class ParametresService {
    async get(userId: string): Promise<ParametresFitnessDto> {
        const [settings] = await db
            .select(columns)
            .from(fitnessSettings)
            .where(eq(fitnessSettings.userId, userId))

        return settings ?? { weight: null, rest: 20 }
    }

    async update(userId: string, settings: ParametresFitnessDto) {
        const [updated] = await db
            .insert(fitnessSettings)
            .values({ ...settings, userId })
            .onConflictDoUpdate({
                target: fitnessSettings.userId,
                set: settings,
            })
            .returning(columns)

        return updated
    }
}
