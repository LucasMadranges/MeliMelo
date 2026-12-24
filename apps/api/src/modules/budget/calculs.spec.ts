import { describe, expect, it } from 'vitest'
import { calculate, type CalculInput } from './calculs'
import { getPeriod } from './period'

const COURSES = 1
const MAISON = 2
const PLAISIR = 3

const depense = (amount: number, typeId: number, recurring = false) => ({
    kind: 'depense' as const,
    amount,
    date: '2027-01-08',
    typeId,
    recurring,
})

const income = {
    kind: 'revenu' as const,
    amount: 210000,
    date: '2026-12-28',
    typeId: null,
    recurring: true,
}
const rent = { ...depense(50000, MAISON, true), date: '2027-01-05' }
const planned = [
    { kind: 'epargne' as const, amount: 20000, date: '2027-01-15' },
    { kind: 'depense' as const, amount: 30000, date: '2027-01-20' },
]

const run = (
    extra: CalculInput['transactions'] = [],
    change: Partial<CalculInput> = {}
) =>
    calculate({
        period: getPeriod('2027-01', 25),
        today: '2027-01-10',
        date: '2027-01-10',
        transactions: [income, rent, ...extra],
        planned,
        pochettes: [{ id: 1, typeId: COURSES, amount: 40000 }],
        ...change,
    })

describe('calculate', () => {
    it('donne le restant prévu sans dépense', () => {
        expect(run().restantPrevu).toBe(70000)
    })

    it.each([
        ["aujourd'hui", '2027-01-10', 160000],
        ['le 15', '2027-01-15', 140000],
        ['le 20', '2027-01-20', 110000],
        ['le 4', '2027-01-04', 210000],
        ['le premier jour', '2026-12-25', 0],
    ])('donne le restant à la date : %s', (_label, date, expected) => {
        expect(run([], { date }).restantDate).toBe(expected)
    })

    it('baisse le prévu pour une dépense sans pochette', () => {
        expect(run([depense(5000, PLAISIR)]).restantPrevu).toBe(65000)
    })

    it('garde le prévu pour une dépense dans une pochette', () => {
        const result = run([depense(8000, COURSES)])

        expect(result.restantPrevu).toBe(70000)
        expect(result.restantDate).toBe(152000)
        expect(result.pochettes).toEqual([
            { id: 1, spent: 8000, remaining: 32000 },
        ])
    })

    it('baisse seulement du dépassement', () => {
        const result = run([depense(43000, COURSES)])

        expect(result.restantPrevu).toBe(67000)
        expect(result.pochettes[0].remaining).toBe(-3000)
    })

    it('garde le prévu quand une charge passe', () => {
        const passed = { ...depense(30000, MAISON, true), date: '2027-01-20' }

        expect(
            run([passed], { today: '2027-01-20', planned: [planned[0]] })
                .restantPrevu
        ).toBe(70000)
    })

    it("n'entame pas une pochette avec une charge fixe", () => {
        const result = run([depense(1000, COURSES, true)])

        expect(result.pochettes[0].spent).toBe(0)
        expect(result.restantPrevu).toBe(69000)
    })

    it('ne réserve plus rien pour un mois passé', () => {
        const result = run([depense(8000, COURSES)], {
            today: '2027-02-10',
            date: '2027-01-24',
            planned: [],
        })

        expect(result.restantPrevu).toBe(152000)
        expect(result.restantPrevu).toBe(result.restantDate)
    })

    it('additionne les dépenses par type, charges incluses', () => {
        const { types } = run([
            depense(1000, COURSES),
            depense(2500, COURSES),
            depense(700, MAISON),
        ])

        expect(types).toEqual([
            { id: MAISON, total: 50700 },
            { id: COURSES, total: 3500 },
        ])
    })
})
