import { expect, it } from 'vitest'
import {
    formatDate,
    formatMonth,
    formatPeriod,
    formatShortDate,
    shiftMonth,
} from './month'

it('change de mois, même en fin d’année', () => {
    expect(shiftMonth('2027-01', -1)).toBe('2026-12')
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
})

it('écrit les mois et les dates en français', () => {
    expect(formatMonth('2027-01')).toBe('Janvier 2027')
    expect(formatDate('2027-01-05')).toBe('mardi 5 janvier')
})

it('écrit les dates courtes', () => {
    expect(formatShortDate('2027-01-01')).toBe('1er janvier')
    expect(formatShortDate('2027-01-11')).toBe('11 janvier')
})

it('écrit les périodes', () => {
    expect(formatPeriod('2027-01-01', '2027-01-31')).toBe(
        'Du 1er au 31 janvier'
    )
    expect(formatPeriod('2026-12-25', '2027-01-24')).toBe(
        'Du 25 décembre au 24 janvier'
    )
})
