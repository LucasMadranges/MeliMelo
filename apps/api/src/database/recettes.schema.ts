import { sql } from 'drizzle-orm'
import {
    boolean,
    check,
    date,
    index,
    integer,
    numeric,
    pgEnum,
    pgTable,
    text,
    unique,
    uniqueIndex,
} from 'drizzle-orm/pg-core'
import { photoId } from './photos.schema'

const id = () => integer('id').primaryKey().generatedAlwaysAsIdentity()

const platId = () =>
    integer('plat_id')
        .notNull()
        .references(() => plats.id, { onDelete: 'cascade' })

export const platCategory = pgEnum('plat_category', [
    'entree',
    'plat',
    'dessert',
])

export const ingredientUnit = pgEnum('ingredient_unit', [
    'piece',
    'g',
    'kg',
    'ml',
    'cl',
    'l',
    'cuillere-soupe',
    'cuillere-cafe',
    'pincee',
])

export const rayon = pgEnum('rayon', [
    'fruits-legumes',
    'frais',
    'viandes-poissons',
    'epicerie',
    'boulangerie',
    'surgeles',
    'boissons',
    'maison',
    'pharmacie',
    'animaux',
    'autre',
])

// Endroit où un produit est rangé à la maison
export const stockPlace = pgEnum('stock_place', [
    'frigo',
    'congelateur',
    'placards',
])

export const repasMoment = pgEnum('repas_moment', ['midi', 'soir'])

// Partagés entre tous les comptes, comme les chats
export const plats = pgTable(
    'plats',
    {
        id: id(),
        name: text('name').notNull(),
        category: platCategory('category').notNull(),
        servings: integer('servings').notNull(),
        prepMinutes: integer('prep_minutes'),
        cookMinutes: integer('cook_minutes'),
        favorite: boolean('favorite').notNull().default(false),
        photoId: photoId(),
    },
    (table) => [check('plats_servings', sql`${table.servings} > 0`)]
)

// Liste commune aux recettes, aux courses et à Frigo
export const ingredients = pgTable(
    'ingredients',
    {
        id: id(),
        name: text('name').notNull(),
        // Vide tant que personne ne l'a choisi
        rayon: rayon('rayon'),
        place: stockPlace('place'),
    },
    (table) => [uniqueIndex('ingredients_name').on(sql`lower(${table.name})`)]
)

export const platIngredients = pgTable(
    'plat_ingredients',
    {
        id: id(),
        platId: platId(),
        ingredientId: integer('ingredient_id')
            .notNull()
            .references(() => ingredients.id),
        position: integer('position').notNull(),
        // Vide pour « à volonté »
        quantity: numeric('quantity', {
            precision: 8,
            scale: 2,
            mode: 'number',
        }),
        unit: ingredientUnit('unit').notNull(),
    },
    (table) => [
        index('plat_ingredients_plat').on(table.platId),
        index('plat_ingredients_ingredient').on(table.ingredientId),
        check('plat_ingredients_quantity', sql`${table.quantity} > 0`),
    ]
)

export const platEtapes = pgTable(
    'plat_etapes',
    {
        id: id(),
        platId: platId(),
        position: integer('position').notNull(),
        text: text('text').notNull(),
    },
    (table) => [index('plat_etapes_plat').on(table.platId)]
)

export const repas = pgTable(
    'repas',
    {
        id: id(),
        date: date('date').notNull(),
        moment: repasMoment('moment').notNull(),
        platId: platId(),
        servings: integer('servings').notNull(),
        // Ingrédients déjà mis dans la liste de courses
        added: boolean('added').notNull().default(false),
    },
    (table) => [
        unique('repas_date_moment').on(table.date, table.moment),
        index('repas_plat').on(table.platId),
        check('repas_servings', sql`${table.servings} > 0`),
    ]
)
