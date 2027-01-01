import { Injectable } from '@nestjs/common'
import { asc, inArray, sql } from 'drizzle-orm'
import { db } from '../../database/database'
import {
    articles,
    codesBarres,
    ingredients,
    platIngredients,
    stocks,
} from '../../database/schema'

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

@Injectable()
export class IngredientsService {
    list() {
        return db
            .select({
                name: ingredients.name,
                rayon: ingredients.rayon,
                place: ingredients.place,
            })
            .from(ingredients)
            .orderBy(asc(sql`lower(${ingredients.name})`))
    }

    // Numéro de chaque ingrédient, créé au besoin. Les clés sont en minuscules :
    // « tomates » et « Tomates » sont le même ingrédient
    async getIds(transaction: Transaction, names: string[]) {
        if (!names.length) return new Map<string, number>()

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

    // Ceux dont le rayon ou l'endroit a été choisi sont gardés, pour ne plus
    // le demander
    async removeUnused(): Promise<void> {
        await db.delete(ingredients).where(
            sql`${ingredients.rayon} is null
            and ${ingredients.place} is null
            and not exists (select from ${stocks} where ${stocks.ingredientId} = ${ingredients.id})
            and not exists (select from ${codesBarres} where ${codesBarres.ingredientId} = ${ingredients.id})
            and not exists (select from ${platIngredients} where ${platIngredients.ingredientId} = ${ingredients.id})
            and not exists (select from ${articles} where ${articles.ingredientId} = ${ingredients.id})`
        )
    }
}
