import { sql } from 'drizzle-orm'
import {
    check,
    date,
    index,
    integer,
    pgEnum,
    pgTable,
    text,
} from 'drizzle-orm/pg-core'
import { user } from './auth.schema'

const id = () => integer('id').primaryKey().generatedAlwaysAsIdentity()

const userId = () =>
    text('user_id').references(() => user.id, { onDelete: 'cascade' })

export const exerciceZone = pgEnum('exercice_zone', [
    'jambes',
    'bras',
    'ventre',
    'corps',
    'souffle',
])

export const exerciceUnit = pgEnum('exercice_unit', ['repetitions', 'secondes'])

export const activiteKind = pgEnum('activite_kind', ['course', 'velo', 'renfo'])

export const fitnessSettings = pgTable('fitness_settings', {
    userId: userId().primaryKey(),
    weight: integer('weight'),
    rest: integer('rest').notNull().default(20),
})

// Sans personne : exercice de base, proposé à tout le monde
export const exercices = pgTable(
    'exercices',
    {
        id: id(),
        userId: userId(),
        name: text('name').notNull(),
        zone: exerciceZone('zone').notNull(),
        drawing: text('drawing').notNull(),
        // Intensité de l'effort (MET), multipliée par 10
        met: integer('met').notNull(),
    },
    (table) => [index('exercices_user').on(table.userId)]
)

export const programmes = pgTable(
    'programmes',
    {
        id: id(),
        userId: userId().notNull(),
        name: text('name').notNull(),
        rounds: integer('rounds').notNull(),
    },
    (table) => [
        index('programmes_user').on(table.userId),
        check('programmes_rounds', sql`${table.rounds} between 1 and 20`),
    ]
)

export const programmeExercices = pgTable(
    'programme_exercices',
    {
        id: id(),
        programmeId: integer('programme_id')
            .notNull()
            .references(() => programmes.id, { onDelete: 'cascade' }),
        // Supprimé avec le compte, sinon le service refuse avant
        exerciceId: integer('exercice_id')
            .notNull()
            .references(() => exercices.id, { onDelete: 'cascade' }),
        position: integer('position').notNull(),
        unit: exerciceUnit('unit').notNull(),
        quantity: integer('quantity').notNull(),
    },
    (table) => [
        index('programme_exercices_programme').on(table.programmeId),
        check('programme_exercices_quantity', sql`${table.quantity} > 0`),
    ]
)

// Durée en secondes, distance en mètres
export const activites = pgTable(
    'activites',
    {
        id: id(),
        userId: userId().notNull(),
        kind: activiteKind('kind').notNull(),
        name: text('name').notNull(),
        date: date('date').notNull(),
        duration: integer('duration').notNull(),
        distance: integer('distance'),
        calories: integer('calories'),
    },
    (table) => [
        index('activites_user_date').on(table.userId, table.date),
        check('activites_duration', sql`${table.duration} > 0`),
    ]
)
