import { sql } from 'drizzle-orm'
import {
    check,
    index,
    integer,
    pgEnum,
    pgTable,
    text,
} from 'drizzle-orm/pg-core'
import { user } from './auth.schema'
import { photoId } from './photos.schema'

const id = () => integer('id').primaryKey().generatedAlwaysAsIdentity()

export const personneGroupe = pgEnum('personne_groupe', [
    'famille',
    'amis',
    'travail',
    'autres',
])

// Partagées entre tous les comptes
export const personnes = pgTable(
    'personnes',
    {
        id: id(),
        name: text('name').notNull(),
        day: integer('day').notNull(),
        month: integer('month').notNull(),
        // Vide quand on ne connaît pas l'âge
        year: integer('year'),
        groupe: personneGroupe('groupe').notNull(),
        // Compte de cette personne, à qui on cache les idées des autres
        userId: text('user_id')
            .unique()
            .references(() => user.id, { onDelete: 'set null' }),
        notes: text('notes'),
        photoId: photoId(),
    },
    (table) => [
        check('personnes_day', sql`${table.day} between 1 and 31`),
        check('personnes_month', sql`${table.month} between 1 and 12`),
    ]
)

export const idees = pgTable(
    'idees',
    {
        id: id(),
        personneId: integer('personne_id')
            .notNull()
            .references(() => personnes.id, { onDelete: 'cascade' }),
        authorId: text('author_id').references(() => user.id, {
            onDelete: 'set null',
        }),
        text: text('text').notNull(),
        details: text('details'),
        // Année de l'anniversaire pour lequel le cadeau est acheté
        boughtFor: integer('bought_for'),
    },
    (table) => [index('idees_personne').on(table.personneId)]
)
