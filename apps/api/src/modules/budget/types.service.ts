import { Injectable, NotFoundException } from '@nestjs/common'
import { and, asc, eq } from 'drizzle-orm'
import { db } from '../../database/database'
import { conflictOn } from '../../database/errors'
import { budgetTypes } from '../../database/schema'
import type { TypeDto } from './budget.dto'

const columns = {
    id: budgetTypes.id,
    name: budgetTypes.name,
    color: budgetTypes.color,
}

const owned = (userId: string, id: number) =>
    and(eq(budgetTypes.userId, userId), eq(budgetTypes.id, id))

@Injectable()
export class TypesService {
    list(userId: string) {
        return db
            .select(columns)
            .from(budgetTypes)
            .where(eq(budgetTypes.userId, userId))
            .orderBy(asc(budgetTypes.name))
    }

    async create(userId: string, type: TypeDto) {
        const [created] = await db
            .insert(budgetTypes)
            .values({ ...type, userId })
            .returning(columns)
            .catch(conflictOn('unique', 'Ce type existe déjà'))

        return created
    }

    async update(userId: string, id: number, type: TypeDto) {
        const [updated] = await db
            .update(budgetTypes)
            .set(type)
            .where(owned(userId, id))
            .returning(columns)
            .catch(conflictOn('unique', 'Ce type existe déjà'))

        if (!updated) throw new NotFoundException('Type introuvable')

        return updated
    }

    async remove(userId: string, id: number): Promise<void> {
        const deleted = await db
            .delete(budgetTypes)
            .where(owned(userId, id))
            .returning({ id: budgetTypes.id })
            .catch(conflictOn('foreignKey', 'Ce type est utilisé'))

        if (!deleted.length) throw new NotFoundException('Type introuvable')
    }

    async assertOwned(userId: string, id: number): Promise<void> {
        if (!(await db.$count(budgetTypes, owned(userId, id)))) {
            throw new NotFoundException('Type introuvable')
        }
    }
}
