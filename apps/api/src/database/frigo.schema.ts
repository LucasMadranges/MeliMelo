import { sql } from 'drizzle-orm'
import {
    check,
    date,
    index,
    integer,
    numeric,
    pgTable,
    text,
} from 'drizzle-orm/pg-core'
import { ingredients, ingredientUnit, stockPlace } from './recettes.schema'

const ingredientId = () =>
    integer('ingredient_id')
        .notNull()
        .references(() => ingredients.id)

const quantity = () =>
    numeric('quantity', { precision: 8, scale: 2, mode: 'number' })

// Ce qu'il y a à la maison, partagé entre tous les comptes
export const stocks = pgTable(
    'stocks',
    {
        id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
        ingredientId: ingredientId(),
        // Vide quand on sait seulement qu'il y en a
        quantity: quantity(),
        unit: ingredientUnit('unit').notNull(),
        place: stockPlace('place').notNull(),
        expiresOn: date('expires_on'),
    },
    (table) => [
        index('stocks_ingredient').on(table.ingredientId),
        check('stocks_quantity', sql`${table.quantity} > 0`),
    ]
)

// Codes-barres déjà scannés, avec le nom choisi dans l'app
export const codesBarres = pgTable(
    'codes_barres',
    {
        code: text('code').primaryKey(),
        ingredientId: ingredientId(),
        quantity: quantity(),
        unit: ingredientUnit('unit').notNull(),
    },
    (table) => [index('codes_barres_ingredient').on(table.ingredientId)]
)
