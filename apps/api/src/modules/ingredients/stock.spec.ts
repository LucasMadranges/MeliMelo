import { describe, expect, it } from 'vitest'
import { getMissing, getUsage, takeFromStock } from './stock'

const g = (quantity: number) => ({ quantity, unit: 'g' }) as const
const kg = (quantity: number) => ({ quantity, unit: 'kg' }) as const
const pieces = (quantity: number | null) =>
    ({ quantity, unit: 'piece' }) as const

describe('getMissing', () => {
    it('garde tout quand il n’y a rien', () => {
        expect(getMissing(g(500), [])).toEqual({ ...g(500), isMissing: true })
    })

    it('ne garde que ce qui manque', () => {
        expect(getMissing(g(500), [g(300), g(100)])).toEqual({
            ...g(100),
            isMissing: true,
        })
        expect(getMissing(kg(2), [g(500)])).toEqual({
            ...kg(1.5),
            isMissing: true,
        })
    })

    it('ne demande rien quand il y en a assez', () => {
        expect(getMissing(g(400), [kg(1)])).toEqual({
            ...g(400),
            isMissing: false,
        })
    })

    it('considère qu’un produit sans quantité suffit', () => {
        expect(getMissing(g(400), [pieces(null)]).isMissing).toBe(false)
        expect(
            getMissing({ quantity: null, unit: 'pincee' }, [g(100)]).isMissing
        ).toBe(false)
    })

    it('ne rachète pas une bouteille pour quelques cuillères', () => {
        expect(
            getMissing({ quantity: 5, unit: 'cuillere-soupe' }, [
                { quantity: 1, unit: 'l' },
            ]).isMissing
        ).toBe(false)
    })

    it('garde l’article quand les unités ne se comparent pas', () => {
        expect(getMissing(g(500), [pieces(3)])).toEqual({
            ...g(500),
            isMissing: true,
        })
    })
})

describe('getUsage', () => {
    it('donne ce qui part et ce qui reste', () => {
        expect(getUsage(g(400), [kg(1)])).toEqual({
            used: g(400),
            left: g(600),
        })
        expect(getUsage(pieces(2), [pieces(5)])).toEqual({
            used: pieces(2),
            left: pieces(3),
        })
    })

    it('ne retire pas plus que ce qu’il y a', () => {
        expect(getUsage(g(500), [g(200)])).toEqual({ used: g(200), left: null })
    })

    it('ignore ce qui ne se mesure pas', () => {
        expect(getUsage(g(500), [])).toBeNull()
        expect(getUsage(g(500), [pieces(2)])).toBeNull()
        expect(getUsage(g(500), [pieces(null)])).toBeNull()
        expect(getUsage(pieces(null), [pieces(2)])).toBeNull()
    })
})

describe('takeFromStock', () => {
    it('vide les produits dans l’ordre', () => {
        expect(
            takeFromStock(g(700), [
                { id: 1, ...g(500) },
                { id: 2, ...pieces(2) },
                { id: 3, ...kg(1) },
                { id: 4, ...g(100) },
            ])
        ).toEqual([
            { id: 1, left: null },
            { id: 3, left: g(800) },
        ])
    })

    it('ne laisse pas de miettes dues aux arrondis', () => {
        expect(takeFromStock(kg(0.3), [{ id: 1, ...g(300) }])).toEqual([
            { id: 1, left: null },
        ])
    })
})
