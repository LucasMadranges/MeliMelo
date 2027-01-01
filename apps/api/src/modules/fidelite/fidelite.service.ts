import { Injectable, NotFoundException } from '@nestjs/common'
import { eq, getTableColumns } from 'drizzle-orm'
import { db } from '../../database/database'
import { conflictOn } from '../../database/errors'
import { cartes, user } from '../../database/schema'
import type { CarteDto, FavoriDto } from './fidelite.dto'

@Injectable()
export class FideliteService {
    async list() {
        const list = await db
            .select({ ...getTableColumns(cartes), owner: user.firstName })
            .from(cartes)
            .leftJoin(user, eq(user.id, cartes.ownerId))

        return list.sort((a, b) => a.name.localeCompare(b.name, 'fr'))
    }

    async create(carte: CarteDto) {
        const [created] = await db
            .insert(cartes)
            .values(carte)
            .returning({ id: cartes.id })
            .catch(conflictOn('foreignKey', 'Compte introuvable'))

        return created
    }

    async update(id: number, change: CarteDto | FavoriDto) {
        const [updated] = await db
            .update(cartes)
            .set(change)
            .where(eq(cartes.id, id))
            .returning({ id: cartes.id })
            .catch(conflictOn('foreignKey', 'Compte introuvable'))

        if (!updated) throw new NotFoundException('Carte introuvable')

        return updated
    }

    async remove(id: number): Promise<void> {
        const deleted = await db
            .delete(cartes)
            .where(eq(cartes.id, id))
            .returning({ id: cartes.id })

        if (!deleted.length) throw new NotFoundException('Carte introuvable')
    }
}
