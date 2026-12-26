import { Injectable, NotFoundException } from '@nestjs/common'
import { asc, between, eq, sql } from 'drizzle-orm'
import { db } from '../../database/database'
import { conflictOn } from '../../database/errors'
import { repas } from '../../database/schema'
import { addDays } from '../budget/period'
import type { RepasDto } from './recettes.dto'

const columns = {
    id: repas.id,
    date: repas.date,
    moment: repas.moment,
    platId: repas.platId,
    servings: repas.servings,
}

@Injectable()
export class RepasService {
    // Les sept jours à partir de la date donnée
    list(start: string) {
        return db
            .select(columns)
            .from(repas)
            .where(between(repas.date, start, addDays(start, 6)))
            .orderBy(asc(repas.date), asc(repas.moment))
    }

    // Un seul plat par repas : le nouveau remplace l'ancien
    async save(item: RepasDto) {
        const [saved] = await db
            .insert(repas)
            .values(item)
            .onConflictDoUpdate({
                target: [repas.date, repas.moment],
                set: {
                    platId: item.platId,
                    servings: item.servings,
                    // Un autre plat demande d'autres courses
                    added: sql`${repas.added} and ${repas.platId} = ${item.platId}`,
                },
            })
            .returning(columns)
            .catch(conflictOn('foreignKey', 'Plat introuvable'))

        return saved
    }

    async remove(id: number): Promise<void> {
        const deleted = await db
            .delete(repas)
            .where(eq(repas.id, id))
            .returning({ id: repas.id })

        if (!deleted.length) throw new NotFoundException('Repas introuvable')
    }
}
