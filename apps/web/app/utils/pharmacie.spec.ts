import { describe, expect, it } from 'vitest'
import {
    describeExpiry,
    describeMedicament,
    describeStock,
    formatContent,
    groupMedicaments,
    parseBoiteCode,
    parseCount,
} from './pharmacie'
import type { Medicament } from './pharmacie.type'

const today = '2027-01-12'

const getMedicament = (change: Partial<Medicament> = {}): Medicament => ({
    id: 1,
    name: 'Doliprane 1000 mg',
    unit: 'comprime',
    usages: ['douleur'],
    threshold: 8,
    notes: null,
    photoId: null,
    isLow: false,
    isOrdered: false,
    boites: [{ id: 1, quantity: 16, expiresOn: '2028-06-30' }],
    ...change,
})

describe('code carré', () => {
    it.each([
        ['01034009359558381728063010LOT42\x1d21ABC123', '2028-06-30'],
        ['\x1d01034009359558382112345\x1d1728063010LOT42', '2028-06-30'],
        // Le jour 00 veut dire la fin du mois
        ['0103400935955838172802001042', '2028-02-29'],
        ['010340093595583810LOT42', null],
        ['010340093595583817289930', null],
    ])('lit %j', (text, expiresOn) => {
        expect(parseBoiteCode(text)).toEqual({
            code: '3400935955838',
            expiresOn,
        })
    })

    it('refuse un autre code', () => {
        expect(parseBoiteCode('https://exemple.fr')).toBeNull()
        expect(parseBoiteCode('17280630')).toBeNull()
        expect(parseBoiteCode('')).toBeNull()
    })
})

describe('quantités', () => {
    it('accorde les unités', () => {
        expect(formatContent(1, 'comprime')).toBe('1 comprimé')
        expect(formatContent(8, 'gelule')).toBe('8 gélules')
        expect(formatContent(null, 'tube')).toBe('')
    })

    it.each([
        ['12', 12],
        [' 8 ', 8],
        ['', null],
        ['0', NaN],
        ['1,5', NaN],
        ['10000', NaN],
    ])('lit « %s »', (value, count) => {
        expect(parseCount(value)).toBe(count)
    })
})

describe('péremption', () => {
    it.each([
        [null, ''],
        ['2026-11-30', 'Périmé depuis novembre 2026'],
        ['2027-01-11', 'Périmé depuis hier'],
        ['2027-01-03', 'Périmé depuis le 3 janvier'],
        ['2027-01-12', "Périme aujourd'hui"],
        ['2027-01-31', 'Périme à la fin du mois'],
        ['2027-02-05', 'Périme le 5 février'],
        ['2027-08-31', "Jusqu'à août 2027"],
        ['2028-06-12', "Jusqu'au 12 juin 2028"],
    ])('décrit %s', (date, text) => {
        expect(describeExpiry(date, today)).toBe(text)
    })
})

describe('liste', () => {
    const perime = getMedicament({
        id: 2,
        usages: ['rhume'],
        boites: [
            { id: 2, quantity: null, expiresOn: '2026-11-30' },
            { id: 3, quantity: null, expiresOn: '2029-01-31' },
        ],
    })
    const bientot = getMedicament({
        id: 3,
        boites: [{ id: 4, quantity: 1, expiresOn: '2027-02-11' }],
    })
    const fini = getMedicament({
        id: 4,
        boites: [],
        isLow: true,
        isOrdered: true,
    })
    const peu = getMedicament({ id: 5, isLow: true })
    const reste = getMedicament({ id: 6 })
    const all = [reste, peu, fini, bientot, perime]
    const getIds = (list: Medicament[]) => list.map(({ id }) => id)

    it('range chaque médicament une seule fois', () => {
        const groups = groupMedicaments(all, 'tout', today)

        expect(getIds(groups.urgent)).toEqual([2, 3])
        expect(getIds(groups.low)).toEqual([5, 4])
        expect(getIds(groups.others)).toEqual([6])
    })

    it('filtre par usage', () => {
        const groups = groupMedicaments(all, 'rhume', today)

        expect(getIds(groups.urgent)).toEqual([2])
        expect(groups.low).toEqual([])
        expect(groups.others).toEqual([])
    })

    it('décrit chaque médicament', () => {
        expect(describeMedicament(perime, today)).toBe(
            'Périmé depuis novembre 2026'
        )
        expect(describeMedicament({ ...bientot, isLow: true }, today)).toBe(
            'Périme le 11 février · il en reste peu'
        )
        expect(describeMedicament(fini, today)).toBe(
            "Il n'y en a plus · dans les courses"
        )
        expect(describeMedicament(peu, today)).toBe('Il en reste peu')
        expect(describeMedicament(reste, today)).toBe("Jusqu'à juin 2028")
    })

    it('résume ce qui reste sur la fiche', () => {
        expect(describeStock(reste)).toBe('Il en reste 16')
        expect(describeStock({ ...peu, isOrdered: true })).toBe(
            'Il en reste 16, ajouté aux courses'
        )
        expect(describeStock(perime)).toBe('')
        expect(describeStock(fini)).toBe("Il n'y en a plus, ajouté aux courses")
    })
})
