import { sql } from 'drizzle-orm'
import {
    boolean,
    check,
    index,
    integer,
    numeric,
    pgTable,
} from 'drizzle-orm/pg-core'
import { ingredients, ingredientUnit } from './recettes.schema'

// Liste de courses, partagée entre tous les comptes
export const articles = pgTable(
    'articles',
    {
        id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
        ingredientId: integer('ingredient_id')
            .notNull()
            .references(() => ingredients.id),
        quantity: numeric('quantity', {
            precision: 8,
            scale: 2,
            mode: 'number',
        }),
        unit: ingredientUnit('unit').notNull(),
        // Dans le panier
        checked: boolean('checked').notNull().default(false),
    },
    (table) => [
        index('articles_ingredient').on(table.ingredientId),
        check('articles_quantity', sql`${table.quantity} > 0`),
    ]
)
