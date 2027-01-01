import { Injectable, NotFoundException } from '@nestjs/common'
import { and, asc, eq, gte, isNull, or, sql } from 'drizzle-orm'
import { db } from '../../database/database'
import {
    ingredients,
    platIngredients,
    plats,
    stocks,
} from '../../database/schema'
import { getToday } from '../budget/period'
import {
    IngredientsService,
    type Transaction,
} from '../ingredients/ingredients.service'
import {
    addQuantities,
    mergeItems,
    type Quantity,
    scaleQuantity,
} from '../ingredients/quantity'
import { getUsage, takeFromStock } from '../ingredients/stock'
import { CodesService } from './codes.service'
import type { PlatCuisineDto, StockDto, UtiliseDto } from './frigo.dto'

type NewStock = typeof stocks.$inferInsert & Quantity

// Les dates les plus proches d'abord, puis les produits sans date
const byDate = sql`${stocks.expiresOn} asc nulls last`

// Une quantité inconnue le reste : on sait seulement qu'il y en a
const addStock = (a: Quantity, b: Quantity) =>
    a.quantity === null || b.quantity === null
        ? { quantity: null, unit: a.unit }
        : addQuantities(a, b)

@Injectable()
export class StocksService {
    constructor(
        private readonly codesService: CodesService,
        private readonly ingredientsService: IngredientsService
    ) {}

    list() {
        return this.select()
    }

    // Sans les produits périmés
    listFresh() {
        return this.select(
            or(isNull(stocks.expiresOn), gte(stocks.expiresOn, getToday()))
        )
    }

    create({ name, quantity, unit, place, expiresOn, code }: StockDto) {
        return db.transaction(async (transaction) => {
            const id = await this.add(transaction, {
                ingredientId: await this.getId(transaction, name),
                quantity,
                unit,
                place,
                expiresOn: expiresOn ?? null,
            })

            if (code) {
                await this.codesService.save(transaction, code, {
                    name,
                    quantity,
                    unit,
                })
            }

            return { id }
        })
    }

    // Même produit, même endroit et même date : les quantités s'additionnent
    async add(transaction: Transaction, stock: NewStock): Promise<number> {
        await this.setPlace(transaction, stock)

        const existing = await transaction
            .select()
            .from(stocks)
            .where(
                and(
                    eq(stocks.ingredientId, stock.ingredientId),
                    eq(stocks.place, stock.place),
                    stock.expiresOn
                        ? eq(stocks.expiresOn, stock.expiresOn)
                        : isNull(stocks.expiresOn)
                )
            )
            .orderBy(asc(stocks.id))
            .for('update')

        for (const { id, quantity, unit } of existing) {
            const sum = addStock({ quantity, unit }, stock)

            if (!sum) continue

            await transaction.update(stocks).set(sum).where(eq(stocks.id, id))

            return id
        }

        const [created] = await transaction
            .insert(stocks)
            .values(stock)
            .returning({ id: stocks.id })

        return created.id
    }

    async update(
        id: number,
        { name, quantity, unit, place, expiresOn }: StockDto
    ) {
        await db.transaction(async (transaction) => {
            const stock = {
                ingredientId: await this.getId(transaction, name),
                quantity,
                unit,
                place,
                expiresOn: expiresOn ?? null,
            }

            this.assertFound(
                await transaction
                    .update(stocks)
                    .set(stock)
                    .where(eq(stocks.id, id))
                    .returning({ id: stocks.id })
            )
            await this.setPlace(transaction, stock)
        })
        await this.ingredientsService.removeUnused()

        return { id }
    }

    async remove(id: number): Promise<void> {
        this.assertFound(
            await db
                .delete(stocks)
                .where(eq(stocks.id, id))
                .returning({ id: stocks.id })
        )
        await this.ingredientsService.removeUnused()
    }

    // Ce que la cuisine d'un plat retirerait de Frigo
    async listUsage({ plat, personnes }: PlatCuisineDto) {
        const [items, stock] = await Promise.all([
            db
                .select({
                    name: ingredients.name,
                    quantity: platIngredients.quantity,
                    unit: platIngredients.unit,
                    servings: plats.servings,
                })
                .from(platIngredients)
                .innerJoin(plats, eq(plats.id, platIngredients.platId))
                .innerJoin(
                    ingredients,
                    eq(ingredients.id, platIngredients.ingredientId)
                )
                .where(eq(plats.id, plat))
                .orderBy(asc(platIngredients.position)),
            this.list(),
        ])
        const needed = mergeItems(
            items.map(({ name, quantity, unit, servings }) => ({
                name,
                quantity: scaleQuantity(quantity, servings, personnes),
                unit,
            }))
        )

        return needed.flatMap((item) => {
            const usage = getUsage(
                item,
                stock.filter(({ name }) => name === item.name)
            )

            return usage ? [{ name: item.name, ...usage }] : []
        })
    }

    async take({ items }: UtiliseDto): Promise<void> {
        await db.transaction(async (transaction) => {
            for (const item of items) {
                const stock = await transaction
                    .select({
                        id: stocks.id,
                        quantity: stocks.quantity,
                        unit: stocks.unit,
                    })
                    .from(stocks)
                    .innerJoin(
                        ingredients,
                        eq(ingredients.id, stocks.ingredientId)
                    )
                    .where(
                        eq(
                            sql`lower(${ingredients.name})`,
                            item.name.toLowerCase()
                        )
                    )
                    .orderBy(byDate, asc(stocks.id))
                    .for('update', { of: stocks })

                for (const { id, left } of takeFromStock(item, stock)) {
                    await (left
                        ? transaction
                              .update(stocks)
                              .set(left)
                              .where(eq(stocks.id, id))
                        : transaction.delete(stocks).where(eq(stocks.id, id)))
                }
            }
        })
        await this.ingredientsService.removeUnused()
    }

    private select(where?: ReturnType<typeof or>) {
        return db
            .select({
                id: stocks.id,
                name: ingredients.name,
                quantity: stocks.quantity,
                unit: stocks.unit,
                place: stocks.place,
                expiresOn: stocks.expiresOn,
            })
            .from(stocks)
            .innerJoin(ingredients, eq(ingredients.id, stocks.ingredientId))
            .where(where)
            .orderBy(
                byDate,
                asc(sql`lower(${ingredients.name})`),
                asc(stocks.id)
            )
    }

    private async getId(transaction: Transaction, name: string) {
        const ids = await this.ingredientsService.getIds(transaction, [name])

        return ids.get(name.toLowerCase())!
    }

    // L'endroit est proposé la prochaine fois
    private async setPlace(
        transaction: Transaction,
        { ingredientId, place }: Pick<NewStock, 'ingredientId' | 'place'>
    ): Promise<void> {
        await transaction
            .update(ingredients)
            .set({ place })
            .where(eq(ingredients.id, ingredientId))
    }

    private assertFound(rows: unknown[]): void {
        if (!rows.length) throw new NotFoundException('Produit introuvable')
    }
}
