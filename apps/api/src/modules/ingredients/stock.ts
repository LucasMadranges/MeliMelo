import { fromBase, type Quantity, toBase, type Unit } from './quantity'

// Trop petit pour se mesurer : en avoir suffit
const smallUnits: Unit[] = ['cuillere-soupe', 'cuillere-cafe', 'pincee']

const getComparable = <T extends Quantity>({ unit }: Quantity, stock: T[]) =>
    stock.filter(
        (item) =>
            item.quantity !== null &&
            toBase(item).unit === toBase({ quantity: null, unit }).unit
    )

const getTotal = (stock: Quantity[]) =>
    stock.reduce((total, item) => total + toBase(item).amount, 0)

// Ce qu'il faut acheter, en tenant compte de ce qu'on a déjà
export function getMissing(
    { quantity, unit }: Quantity,
    stock: Quantity[]
): Quantity & { isMissing: boolean } {
    const needed = { quantity, unit }

    if (!stock.length) return { ...needed, isMissing: true }

    if (
        quantity === null ||
        smallUnits.includes(unit) ||
        stock.some((item) => item.quantity === null)
    ) {
        return { ...needed, isMissing: false }
    }

    const comparable = getComparable(needed, stock)

    if (!comparable.length) return { ...needed, isMissing: true }

    const { amount, unit: base } = toBase(needed)
    const missing = amount - getTotal(comparable)

    return missing >= 0.01
        ? { ...fromBase(missing, base), isMissing: true }
        : { ...needed, isMissing: false }
}

// Ce qui part en cuisinant et ce qui reste, ou rien si ça ne se mesure pas
export function getUsage(needed: Quantity, stock: Quantity[]) {
    const comparable = getComparable(needed, stock)

    if (needed.quantity === null || !comparable.length) return null

    const { amount, unit } = toBase(needed)
    const total = getTotal(comparable)
    const left = total - amount

    return {
        used: fromBase(Math.min(amount, total), unit),
        left: left >= 0.01 ? fromBase(left, unit) : null,
    }
}

// Produits à changer, dans l'ordre reçu. Sans reste, le produit est fini
export function takeFromStock<T extends Quantity & { id: number }>(
    used: Quantity,
    stock: T[]
) {
    const changes: { id: number; left: Quantity | null }[] = []
    let { amount } = toBase(used)

    for (const item of getComparable(used, stock)) {
        if (amount < 0.01) break

        const { amount: owned, unit } = toBase(item)
        const left = owned - amount

        changes.push({
            id: item.id,
            left: left >= 0.01 ? fromBase(left, unit) : null,
        })
        amount -= owned
    }

    return changes
}
