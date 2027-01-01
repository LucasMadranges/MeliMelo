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
import { StocksService } from '../frigo/stocks.service'
import { mergeItems, scaleQuantity } from '../ingredients/quantity'
import { getMissing } from '../ingredients/stock'
import { ArticlesService } from './articles.service'
import type { PlatsPrevusDto } from './courses.dto'

@Injectable()
export class PlatsPrevusService {
    constructor(
        private readonly articlesService: ArticlesService,
        private readonly stocksService: StocksService
    ) {}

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

    // S'il en manque une partie, seul le manque est à acheter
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

        const needed = mergeItems(
            items.map(({ name, quantity, unit, servings, platServings }) => ({
                name,
                quantity: scaleQuantity(quantity, platServings, servings),
                unit,
            }))
        )
        const stock = await this.stocksService.listFresh()

        return needed.map((item) => {
            const owned = stock.filter(
                ({ name }) => name.toLowerCase() === item.name.toLowerCase()
            )

            return {
                name: item.name,
                ...getMissing(item, owned),
                stock: owned.map(({ quantity, unit, place }) => ({
                    quantity,
                    unit,
                    place,
                })),
            }
        })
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
