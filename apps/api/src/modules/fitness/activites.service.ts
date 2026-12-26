import { Injectable, NotFoundException } from '@nestjs/common'
import { and, desc, eq } from 'drizzle-orm'
import { db } from '../../database/database'
import { activites } from '../../database/schema'
import type { ActiviteDto } from './fitness.dto'

const columns = {
    id: activites.id,
    kind: activites.kind,
    name: activites.name,
    date: activites.date,
    duration: activites.duration,
    distance: activites.distance,
    calories: activites.calories,
}

const owned = (userId: string, id: number) =>
    and(eq(activites.userId, userId), eq(activites.id, id))

@Injectable()
export class ActivitesService {
    list(userId: string) {
        return db
            .select(columns)
            .from(activites)
            .where(eq(activites.userId, userId))
            .orderBy(desc(activites.date), desc(activites.id))
    }

    async create(userId: string, activite: ActiviteDto) {
        const [created] = await db
            .insert(activites)
            .values({ ...activite, userId })
            .returning(columns)

        return created
    }

    async update(userId: string, id: number, activite: ActiviteDto) {
        const [updated] = await db
            .update(activites)
            .set(activite)
            .where(owned(userId, id))
            .returning(columns)

        if (!updated) throw new NotFoundException('Activité introuvable')

        return updated
    }

    async remove(userId: string, id: number): Promise<void> {
        const deleted = await db
            .delete(activites)
            .where(owned(userId, id))
            .returning({ id: activites.id })

        if (!deleted.length) throw new NotFoundException('Activité introuvable')
    }
}
