import { Injectable, NotFoundException } from '@nestjs/common'
import { asc, eq, inArray, sql } from 'drizzle-orm'
import { db } from '../../database/database'
import { conflictOn } from '../../database/errors'
import {
    ingredients,
    platEtapes,
    platIngredients,
    plats,
} from '../../database/schema'
import { PhotosService } from '../photos/photos.service'
import type { IngredientDto, PlatDto } from './recettes.dto'

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

const columns = {
    id: plats.id,
    name: plats.name,
    category: plats.category,
    servings: plats.servings,
    prepMinutes: plats.prepMinutes,
    cookMinutes: plats.cookMinutes,
    favorite: plats.favorite,
    photoId: plats.photoId,
}

@Injectable()
export class PlatsService {
    constructor(private readonly photosService: PhotosService) {}

    async list() {
        const [list, allIngredients, allEtapes] = await Promise.all([
            db.select(columns).from(plats).orderBy(asc(plats.name)),
            db
                .select({
                    platId: platIngredients.platId,
                    name: ingredients.name,
                    quantity: platIngredients.quantity,
                    unit: platIngredients.unit,
                })
                .from(platIngredients)
                .innerJoin(
                    ingredients,
                    eq(ingredients.id, platIngredients.ingredientId)
                )
                .orderBy(asc(platIngredients.position)),
            db
                .select({ platId: platEtapes.platId, text: platEtapes.text })
                .from(platEtapes)
                .orderBy(asc(platEtapes.position)),
        ])

        return list.map((plat) => ({
            ...plat,
            ingredients: allIngredients
                .filter(({ platId }) => platId === plat.id)
                .map(({ name, quantity, unit }) => ({ name, quantity, unit })),
            etapes: allEtapes
                .filter(({ platId }) => platId === plat.id)
                .map(({ text }) => text),
        }))
    }

    async listIngredients(): Promise<string[]> {
        const list = await db
            .select({ name: ingredients.name })
            .from(ingredients)
            .orderBy(asc(sql`lower(${ingredients.name})`))

        return list.map(({ name }) => name)
    }

    create({ ingredients: items, etapes, ...plat }: PlatDto) {
        return db
            .transaction(async (transaction) => {
                const [created] = await transaction
                    .insert(plats)
                    .values(plat)
                    .returning({ id: plats.id })

                await this.saveContent(transaction, created.id, items, etapes)

                return created
            })
            .catch(conflictOn('foreignKey', 'Photo introuvable'))
    }

    async update(id: number, { ingredients: items, etapes, ...plat }: PlatDto) {
        const updated = await db
            .transaction(async (transaction) => {
                const [found] = await transaction
                    .update(plats)
                    .set(plat)
                    .where(eq(plats.id, id))
                    .returning({ id: plats.id })

                if (!found) throw new NotFoundException('Plat introuvable')

                await transaction
                    .delete(platIngredients)
                    .where(eq(platIngredients.platId, id))
                await transaction
                    .delete(platEtapes)
                    .where(eq(platEtapes.platId, id))
                await this.saveContent(transaction, id, items, etapes)

                return found
            })
            .catch(conflictOn('foreignKey', 'Photo introuvable'))

        await this.removeUnused()

        return updated
    }

    async setFavorite(id: number, favorite: boolean) {
        const [updated] = await db
            .update(plats)
            .set({ favorite })
            .where(eq(plats.id, id))
            .returning({ id: plats.id, favorite: plats.favorite })

        if (!updated) throw new NotFoundException('Plat introuvable')

        return updated
    }

    async remove(id: number): Promise<void> {
        const deleted = await db
            .delete(plats)
            .where(eq(plats.id, id))
            .returning({ id: plats.id })

        if (!deleted.length) throw new NotFoundException('Plat introuvable')

        await this.removeUnused()
    }

    // Ingrédients et étapes sont enregistrés en entier, dans l'ordre reçu
    private async saveContent(
        transaction: Transaction,
        platId: number,
        items: IngredientDto[],
        etapes: string[]
    ): Promise<void> {
        if (items.length) {
            const ids = await this.getIngredientIds(
                transaction,
                items.map(({ name }) => name)
            )

            await transaction.insert(platIngredients).values(
                items.map(({ name, quantity, unit }, position) => ({
                    platId,
                    ingredientId: ids.get(name.toLowerCase())!,
                    position,
                    quantity,
                    unit,
                }))
            )
        }

        if (etapes.length) {
            await transaction
                .insert(platEtapes)
                .values(
                    etapes.map((text, position) => ({ platId, position, text }))
                )
        }
    }

    // « tomates » et « Tomates » sont le même ingrédient
    private async getIngredientIds(transaction: Transaction, names: string[]) {
        const keys = [...new Set(names.map((name) => name.toLowerCase()))]

        await transaction
            .insert(ingredients)
            .values(names.map((name) => ({ name })))
            .onConflictDoNothing()

        const found = await transaction
            .select({ id: ingredients.id, name: ingredients.name })
            .from(ingredients)
            .where(inArray(sql`lower(${ingredients.name})`, keys))

        return new Map(found.map(({ id, name }) => [name.toLowerCase(), id]))
    }

    private async removeUnused(): Promise<void> {
        await db
            .delete(ingredients)
            .where(
                sql`not exists (select from ${platIngredients} where ${platIngredients.ingredientId} = ${ingredients.id})`
            )
        await this.photosService.removeUnused()
    }
}
