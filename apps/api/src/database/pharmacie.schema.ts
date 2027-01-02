import { sql } from 'drizzle-orm'
import {
    boolean,
    check,
    date,
    index,
    integer,
    pgEnum,
    pgTable,
    text,
    timestamp,
    uniqueIndex,
} from 'drizzle-orm/pg-core'
import { articles } from './courses.schema'
import { photoId } from './photos.schema'

export const medicamentUnit = pgEnum('medicament_unit', [
    'comprime',
    'gelule',
    'sachet',
    'ampoule',
    'dose',
    'flacon',
    'tube',
    'piece',
])

export const medicamentUsage = pgEnum('medicament_usage', [
    'douleur',
    'rhume',
    'allergie',
    'peau',
    'digestion',
    'premiers-soins',
    'autre',
])

const medicamentId = () =>
    integer('medicament_id')
        .notNull()
        .references(() => medicaments.id, { onDelete: 'cascade' })

// Armoire à pharmacie, partagée entre tous les comptes
export const medicaments = pgTable(
    'medicaments',
    {
        id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
        name: text('name').notNull(),
        unit: medicamentUnit('unit').notNull(),
        usages: medicamentUsage('usages').array().notNull(),
        // À reprendre quand il en reste autant ou moins
        threshold: integer('threshold'),
        notes: text('notes'),
        photoId: photoId(),
        // Vide dès que l'article quitte la liste de courses
        articleId: integer('article_id').references(() => articles.id, {
            onDelete: 'set null',
        }),
        // Déjà ajouté aux courses depuis la dernière boîte : retiré à la main,
        // il ne revient pas tout seul
        ordered: boolean('ordered').notNull().default(false),
    },
    (table) => [
        uniqueIndex('medicaments_name').on(sql`lower(${table.name})`),
        check('medicaments_threshold', sql`${table.threshold} > 0`),
    ]
)

export const medicamentBoites = pgTable(
    'medicament_boites',
    {
        id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
        medicamentId: medicamentId(),
        // Vide quand on sait seulement qu'il y en a
        quantity: integer('quantity'),
        expiresOn: date('expires_on'),
    },
    (table) => [
        index('medicament_boites_medicament').on(table.medicamentId),
        check('medicament_boites_quantity', sql`${table.quantity} > 0`),
    ]
)

// Codes déjà scannés, avec la fiche choisie dans l'app
export const medicamentCodes = pgTable(
    'medicament_codes',
    {
        code: text('code').primaryKey(),
        medicamentId: medicamentId(),
        quantity: integer('quantity'),
    },
    (table) => [index('medicament_codes_medicament').on(table.medicamentId)]
)

// Copie de la base publique des médicaments
export const medicamentsOfficiels = pgTable('medicaments_officiels', {
    code: text('code').primaryKey(),
    name: text('name').notNull(),
    quantity: integer('quantity'),
    unit: medicamentUnit('unit').notNull(),
    importedAt: timestamp('imported_at').notNull().defaultNow(),
})
