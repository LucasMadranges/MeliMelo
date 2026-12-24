import { expect, it } from 'vitest'
import { formatDate, formatMonth, shiftMonth } from './month'

it('change de mois, même en fin d’année', () => {
    expect(shiftMonth('2027-01', -1)).toBe('2026-12')
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
})

it('écrit les mois et les dates en français', () => {
    expect(formatMonth('2027-01')).toBe('Janvier 2027')
    expect(formatDate('2027-01-05')).toBe('mardi 5 janvier')
})
