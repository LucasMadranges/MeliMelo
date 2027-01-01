import { describe, expect, it } from 'vitest'
import {
    describeBirthday,
    describeDate,
    describeSoon,
    formatWait,
    getSoon,
    groupPersonnes,
} from './anniversaires'
import type { Personne } from './anniversaires.type'

const today = '2027-01-12'

const personne = (name: string, next: string, change = {}): Personne => ({
    id: 1,
    name,
    day: Number(next.slice(8)),
    month: Number(next.slice(5, 7)),
    year: 1966,
    groupe: 'famille',
    userId: null,
    notes: null,
    photoId: null,
    next,
    ...change,
})

describe('groupPersonnes', () => {
    const personnes = [
        personne('Léa', '2027-01-12', { groupe: 'amis' }),
        personne('Papa', '2027-01-15'),
        personne('Alex', '2027-02-03'),
        personne('Nina', '2028-01-11'),
    ]
    const getNames = (filter: Parameters<typeof groupPersonnes>[1]) => {
        const groups = groupPersonnes(personnes, filter, today)

        return [
            groups.today.map(({ name }) => name),
            ...groups.months.map(({ label, personnes }) => [
                label,
                ...personnes.map(({ name }) => name),
            ]),
        ]
    }

    it('range par mois, avec l’année quand elle change', () => {
        expect(getNames('tous')).toEqual([
            ['Léa'],
            ['Janvier', 'Papa'],
            ['Février', 'Alex'],
            ['Janvier 2028', 'Nina'],
        ])
    })

    it('filtre par groupe', () => {
        expect(getNames('amis')).toEqual([['Léa']])
    })
})

describe('formatWait', () => {
    it.each([
        ['2027-01-12', "aujourd'hui"],
        ['2027-01-13', 'demain'],
        ['2027-01-15', 'dans 3 jours'],
        ['2027-03-12', 'dans 59 jours'],
        ['2027-05-20', 'dans 4 mois'],
        ['2028-01-11', 'dans 11 mois'],
    ])('%s : %s', (next, expected) => {
        expect(formatWait(next, today)).toBe(expected)
    })
})

describe('describeDate', () => {
    it('donne le jour et l’âge', () => {
        expect(describeDate(personne('Papa', '2027-01-15'))).toBe(
            'Vendredi 15 · 61 ans'
        )
        expect(
            describeDate(personne('Nina', '2027-02-01', { year: null }))
        ).toBe('Lundi 1er')
        expect(
            describeDate(personne('Tom', '2027-02-01', { year: 2026 }))
        ).toBe('Lundi 1er · 1 an')
    })
})

describe('describeBirthday', () => {
    it.each([
        [1995, '2027-02-03', '32 ans le mercredi 3 février, dans 22 jours'],
        [null, '2027-02-03', 'Le mercredi 3 février, dans 22 jours'],
        [1997, '2027-01-12', "Fête ses 30 ans aujourd'hui"],
        [null, '2027-01-12', "Fête son anniversaire aujourd'hui"],
        [2026, '2027-01-12', "Fête son premier anniversaire aujourd'hui"],
        [2027, '2027-01-12', "Vient de naître aujourd'hui"],
    ])('né en %s, le %s', (year, next, expected) => {
        expect(describeBirthday(personne('Alex', next, { year }), today)).toBe(
            expected
        )
    })
})

describe('bloc de l’accueil', () => {
    it('garde les 7 prochains jours', () => {
        const personnes = [
            personne('Léa', '2027-01-12'),
            personne('Papa', '2027-01-19'),
            personne('Alex', '2027-01-20'),
        ]

        expect(getSoon(personnes, today).map(({ name }) => name)).toEqual([
            'Léa',
            'Papa',
        ])
    })

    it.each([
        ['2027-01-12', 1966, "Fête ses 61 ans aujourd'hui"],
        ['2027-01-13', 1966, '61 ans demain'],
        ['2027-01-15', 1966, '61 ans vendredi'],
        ['2027-01-15', null, 'Anniversaire vendredi'],
        ['2027-01-19', 1966, '61 ans mardi prochain'],
    ])('%s, né en %s : %s', (next, year, expected) => {
        expect(describeSoon(personne('Papa', next, { year }), today)).toBe(
            expected
        )
    })
})
