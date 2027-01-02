import { boolean, integer, pgTable, text, unique } from 'drizzle-orm/pg-core'
import { user } from './auth.schema'

const userId = () =>
    text('user_id').references(() => user.id, { onDelete: 'cascade' })

// Ce que chacun affiche dans sa page, en plus d'iCloud
export const calendrierSettings = pgTable('calendrier_settings', {
    userId: userId().primaryKey(),
    anniversaires: boolean('anniversaires').notNull().default(true),
    chats: boolean('chats').notNull().default(true),
    repas: boolean('repas').notNull().default(false),
})

export const icloudComptes = pgTable('icloud_comptes', {
    userId: userId().primaryKey(),
    appleId: text('apple_id').notNull(),
    // Mot de passe pour application, chiffré
    password: text('password').notNull(),
})

// Les événements restent dans iCloud
export const icloudCalendriers = pgTable(
    'icloud_calendriers',
    {
        id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
        userId: userId().notNull(),
        url: text('url').notNull(),
        name: text('name').notNull(),
        color: text('color').notNull(),
        isReadOnly: boolean('is_read_only').notNull(),
        isShared: boolean('is_shared').notNull(),
        isShown: boolean('is_shown').notNull().default(true),
    },
    (table) => [unique('icloud_calendriers_url').on(table.userId, table.url)]
)
