import { integer, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core'

// key : nom du fichier dans le stockage S3
export const photos = pgTable('photos', {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    key: uuid('key').notNull().unique().defaultRandom(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const photoId = () =>
    integer('photo_id').references(() => photos.id, { onDelete: 'set null' })
