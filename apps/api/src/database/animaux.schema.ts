import { sql } from 'drizzle-orm'
import {
    boolean,
    check,
    customType,
    date,
    index,
    integer,
    pgEnum,
    pgTable,
    text,
    timestamp,
    unique,
} from 'drizzle-orm/pg-core'

const id = () => integer('id').primaryKey().generatedAlwaysAsIdentity()

const chatId = () =>
    integer('chat_id')
        .notNull()
        .references(() => chats.id, { onDelete: 'cascade' })

const photoId = () =>
    integer('photo_id').references(() => photos.id, { onDelete: 'set null' })

const bytea = customType<{ data: Buffer }>({ dataType: () => 'bytea' })

export const chatSex = pgEnum('chat_sex', ['femelle', 'male'])

export const soinKind = pgEnum('soin_kind', [
    'vaccin',
    'vermifuge',
    'antipuces',
    'autre',
])

export const produitKind = pgEnum('produit_kind', [
    'croquettes',
    'patee',
    'friandise',
])

export const produitStatus = pgEnum('produit_status', ['actuel', 'a-eviter'])

// Dans la base, pour être sauvegardées avec le reste
export const photos = pgTable('photos', {
    id: id(),
    data: bytea('data').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
})

// Partagés entre tous les comptes, contrairement au budget
export const chats = pgTable(
    'chats',
    {
        id: id(),
        name: text('name').notNull(),
        birthDate: date('birth_date').notNull(),
        sex: chatSex('sex').notNull(),
        sterilized: boolean('sterilized').notNull(),
        breed: text('breed'),
        idealWeight: integer('ideal_weight'),
        chip: text('chip'),
        vet: text('vet'),
        photoId: photoId(),
    },
    (table) => [check('chats_ideal_weight', sql`${table.idealWeight} > 0`)]
)

// Poids en grammes
export const pesees = pgTable(
    'pesees',
    {
        id: id(),
        chatId: chatId(),
        date: date('date').notNull(),
        weight: integer('weight').notNull(),
    },
    (table) => [
        unique('pesees_date').on(table.chatId, table.date),
        check('pesees_weight', sql`${table.weight} > 0`),
    ]
)

// date : prévue, ou celle du soin une fois fait
export const soins = pgTable(
    'soins',
    {
        id: id(),
        chatId: chatId(),
        kind: soinKind('kind').notNull(),
        name: text('name').notNull(),
        date: date('date').notNull(),
        repeatMonths: integer('repeat_months'),
        done: boolean('done').notNull().default(false),
    },
    (table) => [
        index('soins_chat').on(table.chatId),
        check('soins_repeat', sql`${table.repeatMonths} > 0`),
    ]
)

export const rendezVous = pgTable(
    'rendez_vous',
    {
        id: id(),
        chatId: chatId(),
        reason: text('reason').notNull(),
        date: date('date').notNull(),
        time: text('time').notNull(),
        vet: text('vet'),
        address: text('address'),
        notes: text('notes'),
    },
    (table) => [index('rendez_vous_chat').on(table.chatId)]
)

export const produits = pgTable(
    'produits',
    {
        id: id(),
        chatId: chatId(),
        kind: produitKind('kind').notNull(),
        name: text('name').notNull(),
        details: text('details'),
        quantity: text('quantity'),
        status: produitStatus('status').notNull(),
        photoId: photoId(),
    },
    (table) => [index('produits_chat').on(table.chatId)]
)
