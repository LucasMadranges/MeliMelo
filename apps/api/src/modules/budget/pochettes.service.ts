import { Injectable, NotFoundException } from '@nestjs/common'
import { and, asc, eq } from 'drizzle-orm'
import { db } from '../../database/database'
import { conflictOn } from '../../database/errors'
import { pochettes } from '../../database/schema'
import type { PochetteDto } from './budget.dto'
import { TypesService } from './types.service'

const columns = {
    id: pochettes.id,
    name: pochettes.name,
    amount: pochettes.amount,
    typeId: pochettes.typeId,
}

const owned = (userId: string, id: number) =>
    and(eq(pochettes.userId, userId), eq(pochettes.id, id))

@Injectable()
export class PochettesService {
    constructor(private readonly typesService: TypesService) {}

    list(userId: string) {
        return db
            .select(columns)
            .from(pochettes)
            .where(eq(pochettes.userId, userId))
            .orderBy(asc(pochettes.name))
    }

    async create(userId: string, item: PochetteDto) {
        await this.typesService.assertOwned(userId, item.typeId)

        const [created] = await db
            .insert(pochettes)
            .values({ ...item, userId })
            .returning(columns)
            .catch(conflictOn('unique', 'Ce type a déjà une pochette'))

        return created
    }

    async update(userId: string, id: number, item: PochetteDto) {
        await this.typesService.assertOwned(userId, item.typeId)

        const [updated] = await db
            .update(pochettes)
            .set(item)
            .where(owned(userId, id))
            .returning(columns)
            .catch(conflictOn('unique', 'Ce type a déjà une pochette'))

        if (!updated) throw new NotFoundException('Pochette introuvable')

        return updated
    }

    async remove(userId: string, id: number): Promise<void> {
        const deleted = await db
            .delete(pochettes)
            .where(owned(userId, id))
            .returning({ id: pochettes.id })

        if (!deleted.length) {
            throw new NotFoundException('Pochette introuvable')
        }
    }
}
