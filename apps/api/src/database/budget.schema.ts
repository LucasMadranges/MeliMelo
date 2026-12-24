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
    unique,
} from 'drizzle-orm/pg-core'
import { user } from './auth.schema'

const id = () => integer('id').primaryKey().generatedAlwaysAsIdentity()

const userId = () =>
    text('user_id')
        .notNull()
        .references(() => user.id, { onDelete: 'cascade' })

// Un type utilisé ne peut pas être supprimé
const typeId = () => integer('type_id').references(() => budgetTypes.id)

export const transactionKind = pgEnum('transaction_kind', [
    'depense',
    'revenu',
    'epargne',
])

export const budgetSettings = pgTable(
    'budget_settings',
    {
        userId: userId().primaryKey(),
        monthStartDay: integer('month_start_day').notNull().default(1),
    },
    (table) => [
        check(
            'budget_settings_day',
            sql`${table.monthStartDay} between 1 and 31`
        ),
    ]
)

export const budgetTypes = pgTable(
    'budget_types',
    {
        id: id(),
        userId: userId(),
        name: text('name').notNull(),
        color: text('color').notNull(),
    },
    (table) => [unique('budget_types_name').on(table.userId, table.name)]
)

// generatedPeriod : dernière période dont la transaction a été créée
export const revenus = pgTable(
    'revenus',
    {
        id: id(),
        userId: userId(),
        name: text('name').notNull(),
        amount: integer('amount').notNull(),
        day: integer('day').notNull(),
        generatedPeriod: text('generated_period').notNull(),
    },
    (table) => [
        index('revenus_user').on(table.userId),
        check('revenus_amount', sql`${table.amount} > 0`),
        check('revenus_day', sql`${table.day} between 1 and 31`),
    ]
)

export const chargesFixes = pgTable(
    'charges_fixes',
    {
        id: id(),
        userId: userId(),
        name: text('name').notNull(),
        amount: integer('amount').notNull(),
        typeId: typeId().notNull(),
        day: integer('day').notNull(),
        month: integer('month'),
        generatedPeriod: text('generated_period').notNull(),
    },
    (table) => [
        index('charges_fixes_user').on(table.userId),
        check('charges_fixes_amount', sql`${table.amount} > 0`),
        check('charges_fixes_day', sql`${table.day} between 1 and 31`),
        check('charges_fixes_month', sql`${table.month} between 1 and 12`),
    ]
)

export const epargnes = pgTable(
    'epargnes',
    {
        id: id(),
        userId: userId(),
        name: text('name').notNull(),
        goal: integer('goal'),
        amount: integer('amount').notNull(),
        day: integer('day').notNull(),
        generatedPeriod: text('generated_period').notNull(),
    },
    (table) => [
        index('epargnes_user').on(table.userId),
        check('epargnes_goal', sql`${table.goal} > 0`),
        check('epargnes_amount', sql`${table.amount} > 0`),
        check('epargnes_day', sql`${table.day} between 1 and 31`),
    ]
)

export const pochettes = pgTable(
    'pochettes',
    {
        id: id(),
        userId: userId(),
        name: text('name').notNull(),
        amount: integer('amount').notNull(),
        typeId: typeId().notNull(),
    },
    (table) => [
        unique('pochettes_type').on(table.userId, table.typeId),
        check('pochettes_amount', sql`${table.amount} > 0`),
    ]
)

export const transactions = pgTable(
    'transactions',
    {
        id: id(),
        userId: userId(),
        kind: transactionKind('kind').notNull(),
        name: text('name').notNull(),
        amount: integer('amount').notNull(),
        date: date('date').notNull(),
        typeId: typeId(),
        epargneId: integer('epargne_id').references(() => epargnes.id, {
            onDelete: 'set null',
        }),
        recurring: boolean('recurring').notNull().default(false),
    },
    (table) => [
        index('transactions_user_date').on(table.userId, table.date),
        check('transactions_amount', sql`${table.amount} > 0`),
    ]
)
