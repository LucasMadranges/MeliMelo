import { afterEach, describe, expect, it, vi } from 'vitest'
import {
    addDays,
    convertPeriod,
    getOccurrence,
    getPeriod,
    getPeriodOf,
    getToday,
    shiftMonth,
} from './period'

const days = Array.from({ length: 31 }, (_, index) => index + 1)
const months = Array.from({ length: 96 }, (_, index) =>
    shiftMonth('2026-01', index)
)

describe('getPeriod', () => {
    it.each([
        ['2027-01', 25, '2026-12-25', '2027-01-24'],
        ['2027-01', 1, '2027-01-01', '2027-01-31'],
        ['2027-01', 15, '2027-01-15', '2027-02-14'],
        ['2027-01', 16, '2026-12-16', '2027-01-15'],
        ['2027-03', 31, '2027-02-28', '2027-03-30'],
    ])('%s avec un début le %i', (month, startDay, start, end) => {
        expect(getPeriod(month, startDay)).toEqual({ month, start, end })
    })

    it('enchaîne les périodes sans trou', () => {
        for (const startDay of days) {
            for (const month of months) {
                const next = getPeriod(shiftMonth(month, 1), startDay)

                expect(addDays(getPeriod(month, startDay).end, 1)).toBe(
                    next.start
                )
            }
        }
    })
})

describe('getPeriodOf', () => {
    it.each([
        ['2026-12-24', 25, '2026-12'],
        ['2026-12-25', 25, '2027-01'],
        ['2027-02-14', 15, '2027-01'],
        ['2027-02-28', 31, '2027-03'],
    ])('%s avec un début le %i', (date, startDay, month) => {
        expect(getPeriodOf(date, startDay).month).toBe(month)
    })
})

describe('getOccurrence', () => {
    it.each([
        [{ day: 5 }, '2027-01', 25, '2027-01-05'],
        [{ day: 28 }, '2027-01', 25, '2026-12-28'],
        [{ day: 31 }, '2027-02', 1, '2027-02-28'],
        [{ day: 30 }, '2027-02', 31, '2027-02-27'],
        [{ day: 30 }, '2027-03', 31, '2027-03-30'],
        [{ day: 5, month: 6 }, '2027-01', 25, null],
        [{ day: 5, month: 1 }, '2027-01', 25, '2027-01-05'],
    ])('%o en %s avec un début le %i', (item, period, startDay, expected) => {
        expect(getOccurrence(item, period, startDay)).toBe(expected)
    })

    it('tombe une seule fois dans chaque période', () => {
        const wrong: string[] = []

        for (const startDay of days) {
            for (const month of months) {
                const { start, end } = getPeriod(month, startDay)

                for (const day of days) {
                    const date = getOccurrence({ day }, month, startDay)

                    if (!date || date < start || date > end) {
                        wrong.push(`${month} début ${startDay} jour ${day}`)
                    }
                }
            }
        }

        expect(wrong).toEqual([])
    })

    it('tombe une fois par an pour une charge annuelle', () => {
        for (const startDay of days) {
            const dates = months
                .slice(0, 12)
                .map((month) =>
                    getOccurrence({ day: 30, month: 6 }, month, startDay)
                )
                .filter(Boolean)

            expect(dates).toHaveLength(1)
        }
    })
})

describe('convertPeriod', () => {
    it.each([
        ['2027-01', 28, 25, 1, '2026-12'],
        ['2027-01', 5, 25, 1, '2027-01'],
    ])(
        '%s, jour %i, début du %i au %i',
        (period, day, oldStartDay, newStartDay, expected) => {
            expect(convertPeriod(period, day, oldStartDay, newStartDay)).toBe(
                expected
            )
        }
    )

    it('garde la même échéance après un changement de réglage', () => {
        const wrong: string[] = []

        for (const oldStartDay of days) {
            for (const newStartDay of days) {
                for (const day of days) {
                    const period = convertPeriod(
                        '2027-01',
                        day,
                        oldStartDay,
                        newStartDay
                    )
                    const before = getOccurrence(
                        { day },
                        '2027-01',
                        oldStartDay
                    )
                    const after = getOccurrence({ day }, period, newStartDay)

                    if (before?.slice(0, 7) !== after?.slice(0, 7)) {
                        wrong.push(`${day}: ${oldStartDay} -> ${newStartDay}`)
                    }
                }
            }
        }

        expect(wrong).toEqual([])
    })
})

describe('getToday', () => {
    afterEach(() => {
        vi.useRealTimers()
    })

    it("suit l'heure de Paris", () => {
        vi.useFakeTimers({ now: new Date('2027-01-09T23:30:00Z') })

        expect(getToday()).toBe('2027-01-10')
    })
})
