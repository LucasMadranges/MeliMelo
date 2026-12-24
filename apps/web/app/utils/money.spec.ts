import { describe, expect, it } from 'vitest'
import {
    amountToInput,
    formatAmount,
    formatShortAmount,
    getShares,
    parseAmount,
} from './money'

const clean = (value: string) => value.replace(/\s/g, ' ')

describe('parseAmount', () => {
    it.each([
        ['12', 1200],
        ['12,5', 1250],
        ['12.50', 1250],
        ['1 234,56', 123456],
        ['1\u202f234,56 €', 123456],
        ['19,99', 1999],
        ['12,345', null],
        ['0', null],
        ['-5', null],
        ['abc', null],
        ['', null],
    ])('« %s » donne %s', (value, expected) => {
        expect(parseAmount(value)).toBe(expected)
    })
})

describe('formatAmount', () => {
    it.each([
        [123456, '1 234,56 €'],
        [-5000, '-50,00 €'],
        [0, '0,00 €'],
    ])('%i donne « %s »', (cents, expected) => {
        expect(clean(formatAmount(cents))).toBe(expected)
    })
})

describe('formatShortAmount', () => {
    it.each([
        [11000, '110 €'],
        [120050, '1 200,50 €'],
        [0, '0 €'],
    ])('%i donne « %s »', (cents, expected) => {
        expect(clean(formatShortAmount(cents))).toBe(expected)
    })
})

describe('amountToInput', () => {
    it('peut être relu par parseAmount', () => {
        expect(amountToInput(123456)).toBe('1234,56')
        expect(parseAmount(amountToInput(123456))).toBe(123456)
    })
})

describe('getShares', () => {
    it.each([
        [
            [1, 1, 1],
            [34, 33, 33],
        ],
        [[5], [100]],
        [[], []],
        [
            [999, 1],
            [100, 0],
        ],
        [
            [50700, 3500],
            [94, 6],
        ],
    ])('%o donne %o', (totals, expected) => {
        expect(getShares(totals)).toEqual(expected)
    })
})
