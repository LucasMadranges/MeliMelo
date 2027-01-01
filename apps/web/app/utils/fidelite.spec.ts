import { describe, expect, it } from 'vitest'
import { cleanNumber, describeCode, formatCode, groupCartes } from './fidelite'
import type { Carte } from './fidelite.type'

const carte = (name: string, favorite = false): Carte => ({
    id: 1,
    name,
    code: '2012345678903',
    format: 'EAN13',
    color: 'lagon',
    ownerId: null,
    owner: null,
    notes: null,
    favorite,
})

describe('groupCartes', () => {
    const cartes = [
        carte('Boulangerie', true),
        carte('Épicerie'),
        carte('Librairie'),
    ]
    const getNames = (list: Carte[], query = '') =>
        groupCartes(list, query).map(({ title, cartes }) => [
            title,
            ...cartes.map(({ name }) => name),
        ])

    it('met les favoris en premier', () => {
        expect(getNames(cartes)).toEqual([
            ['Favoris', 'Boulangerie'],
            ['Autres cartes', 'Épicerie', 'Librairie'],
        ])
    })

    it('ne parle pas d’autres cartes sans favori', () => {
        expect(getNames(cartes.slice(1))).toEqual([
            ['Cartes', 'Épicerie', 'Librairie'],
        ])
        expect(getNames(cartes.slice(0, 1))).toEqual([
            ['Favoris', 'Boulangerie'],
        ])
    })

    it('cherche sans tenir compte des accents ni des majuscules', () => {
        expect(getNames(cartes, ' EPI ')).toEqual([['Résultats', 'Épicerie']])
        expect(getNames(cartes, 'rie')).toEqual([
            ['Résultats', 'Boulangerie', 'Épicerie', 'Librairie'],
        ])
        expect(getNames(cartes, 'zoo')).toEqual([])
    })
})

describe('cleanNumber', () => {
    it.each([
        ['2 012345-678903', 'EAN13', '2012345678903'],
        [' 012345678905 ', 'EAN13', '0012345678905'],
        ['2012 3451', 'EAN8', '20123451'],
        [' FID 01 ', 'Code128', 'FID 01'],
        ['fid-01', 'Code39', 'FID-01'],
    ] as const)('%j en %s : %j', (text, format, expected) => {
        expect(cleanNumber(text, format)).toBe(expected)
    })
})

describe('affichage', () => {
    it('sépare les chiffres comme sous un vrai code-barres', () => {
        expect(formatCode(carte('x'))).toBe('2 012345 678903')
        expect(formatCode({ code: '20123451', format: 'EAN8' })).toBe(
            '2012 3451'
        )
        expect(formatCode({ code: 'FID-01', format: 'QRCode' })).toBe('FID-01')
    })

    it('nomme le type de code', () => {
        expect(describeCode('QRCode')).toBe('QR code')
        expect(describeCode('EAN13')).toBe('Code-barres')
        expect(describeCode('Aztec')).toBe('Code Aztec')
    })
})
