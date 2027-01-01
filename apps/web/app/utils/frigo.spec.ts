import { describe, expect, it } from 'vitest'
import {
    describeExpiry,
    describeOwned,
    findPlace,
    getStep,
    groupStocks,
    normalizeCode,
} from './frigo'
import type { Stock } from './frigo.type'

const today = '2027-01-12'

const stock = (name: string, change: Partial<Stock> = {}): Stock => ({
    id: 1,
    name,
    quantity: null,
    unit: 'piece',
    place: 'frigo',
    expiresOn: null,
    ...change,
})

describe('groupStocks', () => {
    const stocks = [
        stock('Yaourts', { expiresOn: '2027-01-11' }),
        stock('Poulet', { expiresOn: '2027-01-15' }),
        stock('Feta', { expiresOn: '2027-01-16' }),
        stock('Pâtes', { place: 'placards' }),
        stock('Pain', { place: 'congelateur' }),
    ]
    const getNames = (place: Parameters<typeof groupStocks>[1]) => {
        const { urgent, places } = groupStocks(stocks, place, today)

        return [
            urgent.map(({ name }) => name),
            ...places.map(({ label, stocks }) => [
                label,
                ...stocks.map(({ name }) => name),
            ]),
        ]
    }

    it('met en haut ce qui se finit dans les 3 jours', () => {
        expect(getNames('tout')).toEqual([
            ['Yaourts', 'Poulet'],
            ['Frigo', 'Feta'],
            ['Congélateur', 'Pain'],
            ['Placards', 'Pâtes'],
        ])
    })

    it('ne garde que l’endroit choisi', () => {
        expect(getNames('placards')).toEqual([[], ['Placards', 'Pâtes']])
    })
})

describe('describeExpiry', () => {
    it.each([
        [null, ''],
        ['2027-01-09', 'date dépassée depuis 3 jours'],
        ['2027-01-11', 'date dépassée depuis hier'],
        ['2027-01-12', "à manger aujourd'hui"],
        ['2027-01-13', 'à manger demain'],
        ['2027-01-15', 'à manger dans 3 jours'],
        ['2027-01-24', "jusqu'au 24 janvier"],
        ['2028-03-01', "jusqu'au 1er mars 2028"],
    ])('%s : %s', (date, expected) => {
        expect(describeExpiry(date, today)).toBe(expected)
    })
})

describe('describeOwned', () => {
    it('dit ce qu’on a et où', () => {
        expect(
            describeOwned([
                { quantity: 400, unit: 'g', place: 'placards' },
                { quantity: null, unit: 'piece', place: 'congelateur' },
            ])
        ).toBe('400\u00a0g dans les placards, au congélateur')
        expect(describeOwned([])).toBe('')
    })
})

describe('findPlace', () => {
    const known = [
        { name: 'Pain', rayon: 'boulangerie', place: 'congelateur' },
        { name: 'Lait', rayon: 'frais', place: null },
        { name: 'Glace', rayon: 'surgeles', place: null },
        { name: 'Riz', rayon: 'epicerie', place: null },
        { name: 'Lessive', rayon: 'maison', place: null },
        { name: 'Cumin', rayon: null, place: null },
    ] as const

    it.each([
        ['pain ', 'congelateur'],
        ['Lait', 'frigo'],
        ['Glace', 'congelateur'],
        ['Riz', 'placards'],
        ['Cumin', 'placards'],
        ['Inconnu', 'placards'],
        ['Lessive', null],
    ])('%s va dans %s', (name, expected) => {
        expect(findPlace([...known], name)).toBe(expected)
    })
})

describe('getStep', () => {
    it('avance selon l’unité', () => {
        expect(getStep('piece')).toBe(1)
        expect(getStep('g')).toBe(50)
        expect(getStep('kg')).toBe(0.5)
        expect(getStep('l')).toBe(0.5)
    })
})

describe('normalizeCode', () => {
    it('complète les codes américains', () => {
        expect(normalizeCode('3017620422003')).toBe('3017620422003')
        expect(normalizeCode('036000291452')).toBe('0036000291452')
        expect(normalizeCode('96385074')).toBe('96385074')
    })
})
