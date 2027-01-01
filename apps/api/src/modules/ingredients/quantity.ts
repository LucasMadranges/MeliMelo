import type { ingredientUnit } from '../../database/schema'

export type Unit = (typeof ingredientUnit.enumValues)[number]

export interface Quantity {
    // Vide pour « à volonté »
    quantity: number | null
    unit: Unit
}

export interface Item extends Quantity {
    name: string
}

const MAX_QUANTITY = 999_999

// Unités qui se convertissent entre elles, en grammes ou en millilitres
const conversions: Partial<
    Record<Unit, { small: Unit; big: Unit; factor: number }>
> = {
    g: { small: 'g', big: 'kg', factor: 1 },
    kg: { small: 'g', big: 'kg', factor: 1000 },
    ml: { small: 'ml', big: 'l', factor: 1 },
    cl: { small: 'ml', big: 'l', factor: 10 },
    l: { small: 'ml', big: 'l', factor: 1000 },
}

const round = (quantity: number) =>
    Math.min(MAX_QUANTITY, Math.max(0.01, Math.round(quantity * 100) / 100))

// Dans la plus petite unité, pour comparer : 1 kg devient 1000 g
export function toBase({ quantity, unit }: Quantity) {
    const { small, factor } = conversions[unit] ?? { small: unit, factor: 1 }

    return {
        amount: Math.round((quantity ?? 0) * factor * 100) / 100,
        unit: small,
    }
}

export function fromBase(amount: number, unit: Unit) {
    const big = conversions[unit]?.big

    return big && amount >= 1000
        ? { quantity: round(amount / 1000), unit: big }
        : { quantity: round(amount), unit }
}

export function scaleQuantity(
    quantity: number | null,
    from: number,
    to: number
): number | null {
    if (quantity === null || from === to) return quantity

    const scaled = (quantity * to) / from

    return scaled >= 100 ? Math.round(scaled) : round(scaled)
}

// Vide si les unités n'ont pas de rapport, comme 2 pièces et 500 g
export function addQuantities(a: Quantity, b: Quantity): Quantity | null {
    if (b.quantity === null) return { quantity: a.quantity, unit: a.unit }
    if (a.quantity === null) return { quantity: b.quantity, unit: b.unit }

    const first = conversions[a.unit]
    const second = conversions[b.unit]

    // Les grammes et millilitres passent plus bas : 1000 g devient 1 kg
    if (a.unit === b.unit && first?.factor !== 1) {
        return { quantity: round(a.quantity + b.quantity), unit: a.unit }
    }

    if (!first || first.small !== second?.small) return null

    const total = a.quantity * first.factor + b.quantity * second.factor

    return fromBase(total, first.small)
}

export function mergeItems(items: Item[]): Item[] {
    const merged: Item[] = []

    for (const { name, quantity, unit } of items) {
        const item = { name, quantity, unit }
        let isMerged = false

        for (const [index, existing] of merged.entries()) {
            if (existing.name.toLowerCase() !== name.toLowerCase()) continue

            const sum = addQuantities(existing, item)

            if (sum) {
                merged[index] = { name: existing.name, ...sum }
                isMerged = true
                break
            }
        }

        if (!isMerged) merged.push(item)
    }

    return merged
}
