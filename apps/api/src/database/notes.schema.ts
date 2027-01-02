import { sql } from 'drizzle-orm'
import {
    type AnyPgColumn,
    customType,
    index,
    integer,
    jsonb,
    pgTable,
    primaryKey,
    text,
    timestamp,
} from 'drizzle-orm/pg-core'
import type { PageContent } from '../modules/notes/content'
import { user } from './auth.schema'

const bytes = customType<{ data: Uint8Array }>({ dataType: () => 'bytea' })

export const pages = pgTable(
    'pages',
    {
        id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
        parentId: integer('parent_id').references((): AnyPgColumn => pages.id, {
            onDelete: 'cascade',
        }),
        // Vide : partagée. Toujours le même dans une page et ses sous-pages
        ownerId: text('owner_id').references(() => user.id, {
            onDelete: 'cascade',
        }),
        title: text('title').notNull(),
        // Émoji
        icon: text('icon'),
        content: jsonb('content').$type<PageContent>().notNull(),
        // Document partagé (Yjs), d'où viennent le titre et le contenu.
        // Vide jusqu'à la première ouverture
        state: bytes('state'),
        // Contenu sans mise en forme, pour la recherche
        text: text('text').notNull(),
        // Toutes les photos passées par la page : en annulant, l'une d'elles
        // peut revenir dans le texte
        photoIds: integer('photo_ids')
            .array()
            .notNull()
            .default(sql`'{}'`),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedBy: text('updated_by').references(() => user.id, {
            onDelete: 'set null',
        }),
    },
    (table) => [
        index('pages_parent').on(table.parentId),
        index('pages_owner').on(table.ownerId),
    ]
)

// Dernière modification de chacun, pour retrouver ses notes récentes
export const pageEdits = pgTable(
    'page_edits',
    {
        pageId: integer('page_id')
            .notNull()
            .references(() => pages.id, { onDelete: 'cascade' }),
        userId: text('user_id')
            .notNull()
            .references(() => user.id, { onDelete: 'cascade' }),
        editedAt: timestamp('edited_at', { withTimezone: true }).notNull(),
    },
    (table) => [primaryKey({ columns: [table.userId, table.pageId] })]
)
