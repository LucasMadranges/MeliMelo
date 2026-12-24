import type { TransactionKind } from './budget.dto'
import type { Period } from './period'

interface Movement {
    kind: TransactionKind
    amount: number
    date: string
}

export interface CalculInput {
    period: Period
    today: string
    date: string
    transactions: (Movement & { typeId: number | null; recurring: boolean })[]
    // Revenus, charges et versements du mois qui ne sont pas encore passés
    planned: Movement[]
    pochettes: { id: number; typeId: number; amount: number }[]
}

const sum = (amounts: number[]) =>
    amounts.reduce((total, amount) => total + amount, 0)

const getBalance = (movements: Movement[]) =>
    sum(
        movements.map(({ kind, amount }) =>
            kind === 'revenu' ? amount : -amount
        )
    )

export function calculate({
    period,
    today,
    date,
    transactions,
    planned,
    pochettes,
}: CalculInput) {
    const movements = [...transactions, ...planned]
    const depenses = transactions.filter(({ kind }) => kind === 'depense')

    // Une charge fixe est déjà retirée, elle n'entame pas la pochette
    const usages = pochettes.map(({ id, typeId, amount }) => {
        const spent = sum(
            depenses
                .filter((depense) => depense.typeId === typeId)
                .filter((depense) => !depense.recurring)
                .map((depense) => depense.amount)
        )

        return { id, spent, remaining: amount - spent }
    })

    const isFinished = period.end < today
    const reserved = isFinished
        ? 0
        : sum(usages.map(({ remaining }) => Math.max(0, remaining)))

    const totals = new Map<number, number>()

    for (const { typeId, amount } of depenses) {
        if (typeId === null) continue

        totals.set(typeId, (totals.get(typeId) ?? 0) + amount)
    }

    return {
        restantDate: getBalance(
            movements.filter((movement) => movement.date <= date)
        ),
        restantPrevu: getBalance(movements) - reserved,
        pochettes: usages,
        types: [...totals]
            .map(([id, total]) => ({ id, total }))
            .sort((a, b) => b.total - a.total),
    }
}
