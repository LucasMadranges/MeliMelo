import { describe, expect, it } from 'vitest'
import { addQuantities, mergeItems, scaleQuantity } from './quantity'

describe('addQuantities', () => {
    it.each([
        [{ quantity: 2, unit: 'piece' }, { quantity: 3, unit: 'piece' }, 5],
        [{ quantity: 50, unit: 'cl' }, { quantity: 25, unit: 'cl' }, 75],
        [{ quantity: 0.1, unit: 'kg' }, { quantity: 0.2, unit: 'kg' }, 0.3],
    ] as const)('garde la même unité : %j + %j', (a, b, quantity) => {
        expect(addQuantities(a, b)).toEqual({ quantity, unit: a.unit })
    })

    it('convertit les poids et les volumes', () => {
        expect(
            addQuantities(
                { quantity: 500, unit: 'g' },
                { quantity: 1, unit: 'kg' }
            )
        ).toEqual({ quantity: 1.5, unit: 'kg' })
        expect(
            addQuantities(
                { quantity: 0.2, unit: 'kg' },
                { quantity: 100, unit: 'g' }
            )
        ).toEqual({ quantity: 300, unit: 'g' })
        expect(
            addQuantities(
                { quantity: 50, unit: 'cl' },
                { quantity: 0.5, unit: 'l' }
            )
        ).toEqual({ quantity: 1, unit: 'l' })
    })

    it('garde la quantité connue quand l’autre est vide', () => {
        const empty = { quantity: null, unit: 'pincee' } as const
        const milk = { quantity: 2, unit: 'l' } as const

        expect(addQuantities(milk, empty)).toEqual(milk)
        expect(addQuantities(empty, milk)).toEqual(milk)
        expect(addQuantities(empty, empty)).toEqual(empty)
    })

    it('n’additionne pas des unités sans rapport', () => {
        expect(
            addQuantities(
                { quantity: 2, unit: 'piece' },
                { quantity: 500, unit: 'g' }
            )
        ).toBeNull()
    })

    it('ne dépasse pas ce que la base accepte', () => {
        expect(
            addQuantities(
                { quantity: 999_999, unit: 'kg' },
                { quantity: 100_000, unit: 'kg' }
            )?.quantity
        ).toBe(999_999)
    })
})

it('regroupe les ingrédients, sans tenir compte des majuscules', () => {
    expect(
        mergeItems([
            { name: 'Tomates', quantity: 500, unit: 'g' },
            { name: 'Lait', quantity: 1, unit: 'l' },
            { name: 'tomates', quantity: 1, unit: 'kg' },
            { name: 'Tomates', quantity: 2, unit: 'piece' },
            { name: 'Tomates', quantity: 3, unit: 'piece' },
        ])
    ).toEqual([
        { name: 'Tomates', quantity: 1.5, unit: 'kg' },
        { name: 'Lait', quantity: 1, unit: 'l' },
        { name: 'Tomates', quantity: 5, unit: 'piece' },
    ])
})

it('suit le nombre de personnes, comme la fiche du plat', () => {
    expect(scaleQuantity(400, 4, 2)).toBe(200)
    expect(scaleQuantity(500, 3, 2)).toBe(333)
    expect(scaleQuantity(1, 3, 1)).toBe(0.33)
    expect(scaleQuantity(0.01, 50, 1)).toBe(0.01)
    expect(scaleQuantity(null, 4, 2)).toBeNull()
})
