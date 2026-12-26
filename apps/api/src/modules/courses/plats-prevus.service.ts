import { Injectable } from '@nestjs/common'
import { asc, eq, gte, inArray } from 'drizzle-orm'
import { db } from '../../database/database'
import {
    ingredients,
    platIngredients,
    plats,
    repas,
} from '../../database/schema'
import { getToday } from '../budget/period'
import { mergeItems, scaleQuantity } from '../ingredients/quantity'
import { ArticlesService } from './articles.service'
import type { PlatsPrevusDto } from './courses.dto'

@Injectable()
export class PlatsPrevusService {
    constructor(private readonly articlesService: ArticlesService) {}

    // Repas prévus à partir d'aujourd'hui
    listRepas() {
        return db
            .select({
                id: repas.id,
                date: repas.date,
                moment: repas.moment,
                servings: repas.servings,
                name: plats.name,
                photoId: plats.photoId,
                added: repas.added,
            })
            .from(repas)
            .innerJoin(plats, eq(plats.id, repas.platId))
            .where(gte(repas.date, getToday()))
            .orderBy(asc(repas.date), asc(repas.moment))
    }

    async listIngredients(ids: number[]) {
        const items = await db
            .select({
                name: ingredients.name,
                quantity: platIngredients.quantity,
                unit: platIngredients.unit,
                servings: repas.servings,
                platServings: plats.servings,
            })
            .from(repas)
            .innerJoin(plats, eq(plats.id, repas.platId))
            .innerJoin(platIngredients, eq(platIngredients.platId, plats.id))
            .innerJoin(
                ingredients,
                eq(ingredients.id, platIngredients.ingredientId)
            )
            .where(inArray(repas.id, ids))
            .orderBy(
                asc(repas.date),
                asc(repas.moment),
                asc(platIngredients.position)
            )

        return mergeItems(
            items.map(({ name, quantity, unit, servings, platServings }) => ({
                name,
                quantity: scaleQuantity(quantity, platServings, servings),
                unit,
            }))
        )
    }

    async add({ repas: ids, articles }: PlatsPrevusDto): Promise<void> {
        await db.transaction(async (transaction) => {
            await this.articlesService.add(transaction, articles)
            await transaction
                .update(repas)
                .set({ added: true })
                .where(inArray(repas.id, ids))
        })
    }
}
