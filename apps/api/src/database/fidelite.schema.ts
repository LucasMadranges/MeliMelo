import { boolean, integer, pgEnum, pgTable, text } from 'drizzle-orm/pg-core'
import { user } from './auth.schema'

// Noms donnés par le lecteur de codes de l'app (zxing)
export const carteFormat = pgEnum('carte_format', [
    'QRCode',
    'Aztec',
    'PDF417',
    'DataMatrix',
    'Code128',
    'Code39',
    'Code93',
    'ITF',
    'EAN13',
    'EAN8',
    'UPCE',
    'Codabar',
])

export const carteColor = pgEnum('carte_color', [
    'lagon',
    'ambre',
    'rouge',
    'bleu',
    'violet',
    'rose',
    'vert',
    'encre',
])

// Partagées entre tous les comptes, les favoris aussi
export const cartes = pgTable('cartes', {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    name: text('name').notNull(),
    // Contenu exact du code, espaces compris
    code: text('code').notNull(),
    format: carteFormat('format').notNull(),
    color: carteColor('color').notNull(),
    // Vide : la carte est aux deux
    ownerId: text('owner_id').references(() => user.id, {
        onDelete: 'set null',
    }),
    notes: text('notes'),
    favorite: boolean('favorite').notNull().default(false),
})
