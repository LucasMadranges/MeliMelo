import { describe, expect, it } from 'vitest'
import { getBirthday, getNextBirthday, isRealDate } from './birthday'

describe('getNextBirthday', () => {
    it.each([
        [{ day: 15, month: 1 }, '2027-01-12', '2027-01-15'],
        [{ day: 12, month: 1 }, '2027-01-12', '2027-01-12'],
        [{ day: 11, month: 1 }, '2027-01-12', '2028-01-11'],
        [{ day: 29, month: 2 }, '2027-01-12', '2027-02-28'],
        [{ day: 29, month: 2 }, '2027-02-28', '2027-02-28'],
        [{ day: 29, month: 2 }, '2027-03-01', '2028-02-29'],
    ])('%j vu le %s : %s', (birth, today, expected) => {
        expect(getNextBirthday(birth, today)).toBe(expected)
    })
})

describe('getBirthday', () => {
    it('avance le 29 février au 28 les années sans 29', () => {
        expect(getBirthday({ day: 29, month: 2 }, 2026)).toBe('2026-02-28')
        expect(getBirthday({ day: 29, month: 2 }, 2028)).toBe('2028-02-29')
    })
})

describe('isRealDate', () => {
    it.each([
        [{ day: 31, month: 4, year: null }, false],
        [{ day: 29, month: 2, year: null }, true],
        [{ day: 29, month: 2, year: 1995 }, false],
        [{ day: 29, month: 2, year: 1996 }, true],
        [{ day: 12, month: 1, year: 2027 }, true],
        [{ day: 13, month: 1, year: 2027 }, false],
    ])('%j : %s', (birth, expected) => {
        expect(isRealDate(birth, '2027-01-12')).toBe(expected)
    })
})
