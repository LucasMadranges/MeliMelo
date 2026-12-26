import { describe, expect, it } from 'vitest'
import {
    estimateCalories,
    formatClock,
    formatDuration,
    formatWeek,
    getProgrammeSummary,
    getWeek,
    getWeekSummary,
    groupByWeek,
    parseDistance,
} from './fitness'
import type { Activite, Programme } from './fitness.type'

const activite = (change: Partial<Activite>): Activite => ({
    id: 1,
    kind: 'course',
    name: 'Course à pied',
    date: '2027-01-13',
    duration: 1920,
    distance: 5200,
    calories: 370,
    ...change,
})

const programme = {
    id: 1,
    name: 'Matin',
    rounds: 2,
    exercices: [
        { unit: 'repetitions', quantity: 10, met: 50 },
        { unit: 'secondes', quantity: 30, met: 80 },
    ],
} as Programme

describe('getProgrammeSummary', () => {
    it('compte les tours et le repos entre les exercices', () => {
        // 2 × (30 + 30) s d’effort et 3 × 20 s de repos
        expect(
            getProgrammeSummary(programme, { weight: 70_000, rest: 20 })
        ).toEqual({ duration: 180, calories: 18 })
    })

    it('n’invente pas de calories sans le poids', () => {
        expect(
            getProgrammeSummary(programme, { weight: null, rest: 20 }).calories
        ).toBeNull()
    })

    it('vaut zéro pour un programme vide', () => {
        expect(
            getProgrammeSummary(
                { ...programme, exercices: [] },
                { weight: 70_000, rest: 20 }
            )
        ).toEqual({ duration: 0, calories: 0 })
    })
})

describe('estimateCalories', () => {
    it.each([
        ['course', 1920, 5200, 364],
        ['course', 754, null, 144],
        ['velo', 2100, 10_500, 278],
        ['velo', 3600, 12_000, 280],
        ['renfo', 900, null, 88],
    ] as const)('%s de %i s et %s m', (kind, duration, distance, expected) => {
        expect(estimateCalories(kind, duration, distance, 70_000)).toBe(
            expected
        )
    })

    it('reste vide sans le poids', () => {
        expect(estimateCalories('course', 600, null, null)).toBeNull()
    })
})

describe('semaines', () => {
    it.each(['2027-01-11', '2027-01-14', '2027-01-17'])(
        'commence le lundi (%s)',
        (date) => {
            expect(getWeek(date)).toEqual({
                start: '2027-01-11',
                end: '2027-01-17',
            })
        }
    )

    it('additionne les activités de la semaine', () => {
        const summary = getWeekSummary(
            [
                activite({}),
                activite({ duration: 2100, distance: null, calories: null }),
                activite({ date: '2027-01-17', duration: 60, distance: 300 }),
                activite({ date: '2027-01-18' }),
                activite({ date: '2027-01-10' }),
            ],
            '2027-01-11'
        )

        expect(summary).toEqual({
            count: 3,
            duration: 4080,
            distance: 5500,
            calories: 740,
            days: [0, 0, 4020, 0, 0, 0, 60],
        })
    })

    it('regroupe par semaine en gardant l’ordre', () => {
        const groups = groupByWeek([
            activite({ id: 3, date: '2027-01-16' }),
            activite({ id: 2, date: '2027-01-11' }),
            activite({ id: 1, date: '2027-01-10' }),
        ])

        expect(
            groups.map(({ start, activites }) => [
                start,
                activites.map(({ id }) => id),
            ])
        ).toEqual([
            ['2027-01-11', [3, 2]],
            ['2027-01-04', [1]],
        ])
    })
})

describe('formats', () => {
    it.each([
        [0, '0 min'],
        [45, '45 s'],
        [900, '15 min'],
        [3600, '1 h'],
        [4920, '1 h 22'],
        [3900, '1 h 05'],
    ])('durée de %i s', (seconds, expected) => {
        expect(formatDuration(seconds).replace(/\u00a0/g, ' ')).toBe(expected)
    })

    it.each([
        [8, '0:08'],
        [68, '1:08'],
        [3725, '1:02:05'],
    ])('chronomètre à %i s', (seconds, expected) => {
        expect(formatClock(seconds)).toBe(expected)
    })

    it.each([
        ['5,2', 5200],
        ['10.5 km', 10_500],
        ['', null],
        ['abc', 0],
        ['0', 0],
    ])('distance « %s »', (value, expected) => {
        expect(parseDistance(value)).toBe(expected)
    })
})

describe('formatWeek', () => {
    it.each([
        ['2027-01-11', 'Cette semaine'],
        ['2027-01-04', 'La semaine dernière'],
        ['2027-01-18', 'La semaine prochaine'],
        ['2027-01-25', 'Du 25 au 31 janvier'],
    ])('%s', (start, expected) => {
        expect(formatWeek(start, '2027-01-13')).toBe(expected)
    })
})
