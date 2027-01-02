import { Injectable, NotFoundException } from '@nestjs/common'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import { db } from '../../database/database'
import { articles, ingredients } from '../../database/schema'
import { CodesService } from '../frigo/codes.service'
import { StocksService } from '../frigo/stocks.service'
import {
    IngredientsService,
    type Transaction,
} from '../ingredients/ingredients.service'
import { addQuantities, type Item } from '../ingredients/quantity'
import type { ArticleDto, RangementDto } from './courses.dto'

@Injectable()
export class ArticlesService {
    constructor(
        private readonly codesService: CodesService,
        private readonly ingredientsService: IngredientsService,
        private readonly stocksService: StocksService
    ) {}

    list() {
        return db
            .select({
                id: articles.id,
                name: ingredients.name,
                quantity: articles.quantity,
                unit: articles.unit,
                rayon: sql<string>`coalesce(${ingredients.rayon}, 'autre')`,
                checked: articles.checked,
            })
            .from(articles)
            .innerJoin(ingredients, eq(ingredients.id, articles.ingredientId))
            .orderBy(asc(sql`lower(${ingredients.name})`), asc(articles.id))
    }

    create({ rayon, code, ...item }: ArticleDto) {
        return db.transaction(async (transaction) => {
            const id = await this.addToRayon(transaction, item, rayon)
            if (code) await this.codesService.save(transaction, code, item)

            return { id }
        })
    }

    async addToRayon(
        transaction: Transaction,
        item: Item,
        rayon: ArticleDto['rayon']
    ): Promise<number> {
        const [id] = await this.add(transaction, [item])
        await this.setRayon(transaction, item.name, rayon)

        return id
    }

    // Un article pas encore acheté s'additionne, si les unités vont ensemble
    async add(transaction: Transaction, items: Item[]): Promise<number[]> {
        const ingredientIds = await this.ingredientsService.getIds(
            transaction,
            items.map(({ name }) => name)
        )
        const ids: number[] = []

        for (const item of items) {
            const ingredientId = ingredientIds.get(item.name.toLowerCase())!
            const existing = await transaction
                .select()
                .from(articles)
                .where(
                    and(
                        eq(articles.ingredientId, ingredientId),
                        eq(articles.checked, false)
                    )
                )
                .orderBy(asc(articles.id))
                .for('update')
            const match = existing
                .map(({ id, ...current }) => ({
                    id,
                    sum: addQuantities(current, item),
                }))
                .find(({ sum }) => sum)

            if (match?.sum) {
                await transaction
                    .update(articles)
                    .set(match.sum)
                    .where(eq(articles.id, match.id))
                ids.push(match.id)
                continue
            }

            const [created] = await transaction
                .insert(articles)
                .values({
                    ingredientId,
                    quantity: item.quantity,
                    unit: item.unit,
                })
                .returning({ id: articles.id })
            ids.push(created.id)
        }

        return ids
    }

    async update(id: number, { rayon, name, quantity, unit }: ArticleDto) {
        await db.transaction(async (transaction) => {
            const ids = await this.ingredientsService.getIds(transaction, [
                name,
            ])
            const updated = await transaction
                .update(articles)
                .set({
                    ingredientId: ids.get(name.toLowerCase())!,
                    quantity,
                    unit,
                })
                .where(eq(articles.id, id))
                .returning({ id: articles.id })

            this.assertFound(updated)
            await this.setRayon(transaction, name, rayon)
        })
        await this.ingredientsService.removeUnused()

        return { id }
    }

    async check(id: number, checked: boolean) {
        const updated = await db
            .update(articles)
            .set({ checked })
            .where(eq(articles.id, id))
            .returning({ id: articles.id, checked: articles.checked })

        this.assertFound(updated)

        return updated[0]
    }

    async remove(id: number): Promise<void> {
        this.assertFound(
            await db
                .delete(articles)
                .where(eq(articles.id, id))
                .returning({ id: articles.id })
        )
        await this.ingredientsService.removeUnused()
    }

    async emptyBasket(): Promise<void> {
        await db.delete(articles).where(eq(articles.checked, true))
        await this.ingredientsService.removeUnused()
    }

    // Sans endroit, l'article quitte seulement le panier. Un article ajouté au
    // panier entre-temps y reste
    async store({ articles: choices }: RangementDto): Promise<void> {
        const places = new Map(choices.map(({ id, place }) => [id, place]))

        await db.transaction(async (transaction) => {
            const removed = await transaction
                .delete(articles)
                .where(
                    and(
                        eq(articles.checked, true),
                        inArray(articles.id, [...places.keys()])
                    )
                )
                .returning()

            for (const { id, ingredientId, quantity, unit } of removed) {
                const place = places.get(id)

                if (!place) continue

                await this.stocksService.add(transaction, {
                    ingredientId,
                    quantity,
                    unit,
                    place,
                    expiresOn: null,
                })
            }
        })
        await this.ingredientsService.removeUnused()
    }

    private async setRayon(
        transaction: Transaction,
        name: string,
        rayon: ArticleDto['rayon']
    ): Promise<void> {
        await transaction
            .update(ingredients)
            .set({ rayon })
            .where(eq(sql`lower(${ingredients.name})`, name.toLowerCase()))
    }

    private assertFound(rows: unknown[]): void {
        if (!rows.length) throw new NotFoundException('Article introuvable')
    }
}
