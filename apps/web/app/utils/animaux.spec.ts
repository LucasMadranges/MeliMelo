import { describe, expect, it } from 'vitest'
import {
    addMonths,
    formatCatAge,
    formatCountdown,
    formatDateNear,
    formatTime,
    formatWeight,
    getAgeInMonths,
    getDirectionsUrl,
    getReferenceWeight,
    getWeightChart,
    parseWeight,
} from './animaux'

it.each([
    [4300, '4,3 kg'],
    [4000, '4 kg'],
    [4250, '4,25 kg'],
    [950, '0,95 kg'],
])('écrit %i g : %s', (weight, label) => {
    expect(formatWeight(weight).replace(/\s/g, ' ')).toBe(label)
})

it.each([
    ['4,3', 4300],
    ['4.25 kg', 4250],
    [' 0,9 ', 900],
    ['4,3,1', null],
    ['', null],
    ['0', null],
    ['-2', null],
])('lit le poids « %s »', (value, weight) => {
    expect(parseWeight(value)).toBe(weight)
})

it.each([
    ['2026-03-10', '2026-03-31', 0, "Moins d'un mois"],
    ['2026-03-10', '2027-01-09', 9, '9 mois'],
    ['2026-03-10', '2027-01-10', 10, '10 mois'],
    ['2026-01-31', '2026-02-28', 0, "Moins d'un mois"],
    ['2025-03-10', '2027-03-10', 24, '2 ans'],
    ['2020-03-10', '2027-01-10', 82, '6 ans'],
])('né le %s, au %s : %i mois', (birthDate, date, months, label) => {
    expect(getAgeInMonths(birthDate, date)).toBe(months)
    expect(formatCatAge(birthDate, date)).toBe(label)
})

it.each([
    ['2027-01-12', "Aujourd'hui"],
    ['2027-01-13', 'Demain'],
    ['2027-01-20', '8 jours'],
    ['2027-01-11', '1 jour'],
    ['2027-01-09', '3 jours'],
])('compte les jours jusqu’au %s : %s', (date, label) => {
    expect(formatCountdown(date, '2027-01-12')).toBe(label)
})

it("n'écrit l'année que pour une date éloignée", () => {
    expect(formatDateNear('2027-01-20', '2026-12-24')).toBe('20 janvier')
    expect(formatDateNear('2027-12-24', '2026-12-24')).toBe('24 décembre 2027')
    expect(formatDateNear('2025-01-01', '2026-12-24')).toBe('1er janvier 2025')
})

it('écrit une heure', () => {
    expect(formatTime('14:30')).toBe('14 h 30')
    expect(formatTime('09:00')).toBe('9 h')
})

describe('courbe de poids', () => {
    it('grandit jusqu’au poids idéal, puis reste stable', () => {
        const weights = Array.from({ length: 30 }, (_, month) =>
            getReferenceWeight(month / 2, 4500)
        )

        expect(weights).toEqual([...weights].sort((a, b) => a - b))
        expect(getReferenceWeight(7, 4500)).toBeCloseTo(3600)
        expect(getReferenceWeight(12, 4500)).toBe(4500)
        expect(getReferenceWeight(80, 4500)).toBe(4500)
    })

    it('montre toute la première année d’un chaton', () => {
        const chart = getWeightChart('2026-03-10', 4500, [
            { date: '2027-01-10', weight: 4300 },
            { date: '2026-06-10', weight: 1400 },
        ])

        expect(chart).toMatchObject({
            start: 2,
            end: 12,
            min: 0,
            max: 5,
            ageTicks: [2, 4, 6, 8, 10, 12],
            weightTicks: [0, 1, 2, 3, 4, 5],
        })
        expect(chart.points.map(({ weight }) => weight)).toEqual([1400, 4300])
        expect(chart.points[1]!.age).toBeCloseTo(10, 0)
        expect(chart.reference[0]!.age).toBe(2)
        expect(chart.reference.at(-1)).toEqual({ age: 12, weight: 4500 })
    })

    it('se rapproche des pesées d’un chat adulte', () => {
        const chart = getWeightChart('2020-01-10', null, [
            { date: '2026-01-10', weight: 5300 },
            { date: '2026-03-10', weight: 5600 },
        ])

        expect(chart).toMatchObject({ start: 72, end: 78, min: 4, max: 6 })
        expect(chart.reference).toEqual([])
    })

    it.each([1, 7, 20, 60, 200])(
        'garde des repères lisibles sur %i mois',
        (months) => {
            const last = new Date(Date.UTC(2010, months, 10))
            const { ageTicks, start, end } = getWeightChart(
                '2010-01-10',
                4500,
                [
                    { date: '2010-01-20', weight: 200 },
                    { date: last.toISOString().slice(0, 10), weight: 9000 },
                ]
            )

            expect(ageTicks.length).toBeLessThanOrEqual(7)
            expect(ageTicks.length).toBeGreaterThan(2)
            expect(Math.min(...ageTicks)).toBeGreaterThanOrEqual(start)
            expect(Math.max(...ageTicks)).toBeLessThanOrEqual(end)
        }
    )
})

it.each([
    ['2027-01-12', 1, '2027-02-12'],
    ['2026-11-30', 3, '2027-02-28'],
    ['2026-12-31', 6, '2027-06-30'],
])('ajoute au %s %i mois : %s', (date, months, next) => {
    expect(addMonths(date, months)).toBe(next)
})

it("ouvre l'itinéraire dans l'app de cartes du téléphone", () => {
    const address = '12 rue des Tilleuls & Co'
    const encoded = '12%20rue%20des%20Tilleuls%20%26%20Co'

    expect(getDirectionsUrl(address, 'Mozilla/5.0 (iPhone; CPU)')).toBe(
        `https://maps.apple.com/?daddr=${encoded}`
    )
    expect(getDirectionsUrl(address, 'Mozilla/5.0 (Linux; Android 16)')).toBe(
        `https://www.google.com/maps/dir/?api=1&destination=${encoded}`
    )
})
