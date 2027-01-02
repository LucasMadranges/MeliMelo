import { describe, expect, it } from 'vitest'
import {
    addHour,
    describeDates,
    fixEnd,
    getAlerts,
    getDots,
    getMonthDays,
    getSemaine,
    getTimeInfo,
    groupByDay,
} from './calendrier'
import type { Autre, Evenement } from './calendrier.type'

const evenement = (change: Partial<Evenement> = {}): Evenement => ({
    title: 'Dentiste',
    start: '2027-01-12',
    end: '2027-01-12',
    startTime: '09:30',
    endTime: '10:15',
    place: null,
    notes: null,
    alert: null,
    calendrierId: 1,
    url: '1',
    etag: '1',
    isRecurring: false,
    ...change,
})

const autre = (change: Partial<Autre> = {}): Autre => ({
    kind: 'repas',
    title: 'Gratin',
    details: 'Repas du soir',
    date: '2027-01-12',
    time: null,
    path: '/',
    ...change,
})

describe('getMonthDays', () => {
    it.each([
        // Commence un lundi et dure quatre semaines
        ['2027-02', '2027-02-01', '2027-02-28', 28],
        ['2027-01', '2026-12-28', '2027-01-31', 35],
        ['2027-05', '2027-04-26', '2027-06-06', 42],
    ])('%s : semaines complètes', (month, first, last, count) => {
        const days = getMonthDays(month)

        expect([days[0], days.at(-1), days.length]).toEqual([
            first,
            last,
            count,
        ])
    })
})

describe('groupByDay', () => {
    const days = getMonthDays('2027-01')
    const titles = (day: string, ...lists: [Evenement[], Autre[]]) =>
        (groupByDay(...lists, days).get(day) ?? []).map((item) =>
            item.type === 'autre' ? item.autre.title : item.evenement.title
        )

    it('met la journée entière, puis les heures, puis les repas', () => {
        const list = [
            evenement({ title: 'Yoga', startTime: '18:30' }),
            evenement(),
            evenement({ title: 'Congé', startTime: null, endTime: null }),
        ]
        const autres = [
            autre(),
            autre({ kind: 'chat', title: 'Moka', time: '14:30' }),
            autre({ kind: 'anniversaire', title: 'Julie' }),
        ]

        expect(titles('2027-01-12', list, autres)).toEqual([
            'Julie',
            'Congé',
            'Dentiste',
            'Moka',
            'Yoga',
            'Gratin',
        ])
    })

    it('répète un événement sur chacun de ses jours', () => {
        const trip = evenement({
            start: '2026-12-20',
            end: '2026-12-29',
            startTime: null,
            endTime: null,
        })
        const found = [...groupByDay([trip], [], days)]
            .filter(([, items]) => items.length)
            .map(([day]) => day)

        expect(found).toEqual(['2026-12-28', '2026-12-29'])
    })

    it("s'arrête la veille quand il finit à minuit", () => {
        const night = evenement({ end: '2027-01-13', endTime: '00:00' })

        expect(titles('2027-01-13', [night], [])).toEqual([])
    })
})

describe('getDots', () => {
    const colors = new Map([
        [1, '#111111'],
        [2, '#222222'],
        [3, '#333333'],
        [4, '#444444'],
    ])

    it('une pastille par couleur, trois au plus', () => {
        const dots = (ids: number[], autres: Autre[] = []) =>
            getDots(
                groupByDay(
                    ids.map((calendrierId) => evenement({ calendrierId })),
                    autres,
                    ['2027-01-12']
                ).get('2027-01-12')!,
                colors
            )

        expect(dots([1, 1, 2])).toEqual(['#111111', '#222222'])
        expect(dots([1, 2, 3, 4])).toHaveLength(3)
        expect(dots([], [autre()])).toEqual(['var(--color-text-soft)'])
    })
})

describe('libellés', () => {
    it.each([
        [{}, ['Mardi 12 janvier', 'De 9 h 30 à 10 h 15']],
        [
            { startTime: null, endTime: null },
            ['Mardi 12 janvier', 'Toute la journée'],
        ],
        [
            { end: '2027-01-14', startTime: null, endTime: null },
            ['Du mardi 12 janvier', 'au jeudi 14 janvier'],
        ],
        [
            { end: '2027-01-13', startTime: '22:00', endTime: '01:00' },
            ['Du mardi 12 janvier à 22 h', 'au mercredi 13 janvier à 1 h'],
        ],
    ])('dates : %j', (change, expected) => {
        expect(describeDates(evenement(change))).toEqual(expected)
    })

    it("donne l'heure utile pour chaque jour", () => {
        const night = evenement({ end: '2027-01-14', endTime: '01:00' })

        expect(getTimeInfo(night, '2027-01-12')).toBe('9 h 30')
        expect(getTimeInfo(night, '2027-01-13')).toBeNull()
        expect(getTimeInfo(night, '2027-01-14')).toBe("Jusqu'à 1 h")
    })

    it("garde une alerte choisie sur l'iPhone", () => {
        expect(getAlerts(false, 60).map(({ value }) => value)).not.toContain(45)
        expect(getAlerts(false, 45)).toContainEqual({
            value: 45,
            label: '45 minutes avant',
        })
        expect(getAlerts(true, 900)).toContainEqual({
            value: 900,
            label: 'La veille à 9 h',
        })
    })
})

describe('fixEnd', () => {
    it('avance la fin quand le début la dépasse', () => {
        expect(addHour('2027-01-31', '23:30')).toEqual(['2027-02-01', '00:30'])
        expect(
            fixEnd({
                start: '2027-01-15',
                startTime: '14:00',
                end: '2027-01-12',
                endTime: '11:00',
            })
        ).toEqual(['2027-01-15', '15:00'])
        expect(
            fixEnd({
                start: '2027-01-12',
                startTime: '09:00',
                end: '2027-01-12',
                endTime: '11:00',
            })
        ).toEqual(['2027-01-12', '11:00'])
    })
})

describe('getSemaine', () => {
    const days = ['2027-01-12', '2027-01-13', '2027-01-14']
    const getTitles = (evenements: Evenement[], autres: Autre[] = []) =>
        getSemaine(evenements, autres, days).map(({ day, item }) => [
            day,
            item.type === 'autre' ? item.autre.title : item.evenement.title,
        ])

    it('garde les événements et les rendez-vous des chats, dans l’ordre', () => {
        expect(
            getTitles(
                [
                    evenement({
                        title: 'Yoga',
                        start: '2027-01-13',
                        end: '2027-01-13',
                    }),
                    evenement(),
                ],
                [
                    autre(),
                    autre({ kind: 'anniversaire', title: 'Julie' }),
                    autre({
                        kind: 'chat',
                        title: 'Moka : vaccin',
                        time: '08:00',
                    }),
                ]
            )
        ).toEqual([
            ['2027-01-12', 'Moka : vaccin'],
            ['2027-01-12', 'Dentiste'],
            ['2027-01-13', 'Yoga'],
        ])
    })

    it('montre une seule fois un événement de plusieurs jours', () => {
        const trip = {
            title: 'Voyage',
            end: '2027-01-20',
            startTime: null,
            endTime: null,
        }

        expect(
            getTitles([evenement({ ...trip, start: '2027-01-13' })])
        ).toEqual([['2027-01-13', 'Voyage']])
        expect(
            getTitles([evenement({ ...trip, start: '2027-01-10' })])
        ).toEqual([['2027-01-12', 'Voyage']])
    })
})
