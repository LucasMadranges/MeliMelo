import { describe, expect, it } from 'vitest'
import { decode, getContent, parseOfficiels } from './officiel'

describe('Base publique des médicaments', () => {
    it.each([
        ['plaquette(s) PVC-aluminium de 8  comprimé(s)', 8, 'comprime'],
        ['2 plaquette(s) PVC PVDC aluminium de 20 comprimé(s)', 40, 'comprime'],
        ['14 plaquettes de 8 comprimés (multiple : 2 x 56)', 112, 'comprime'],
        ['plaquette(s) aluminium de 5 lyophilisat(s)', 5, 'comprime'],
        ['30 plaquette(s) aluminium de 1 gélule(s)', 30, 'gelule'],
        ['8 sachet(s)-dose(s) papier aluminium de 4 g', 8, 'sachet'],
        ['6 ampoule(s) en verre de 4 ml', 6, 'ampoule'],
        ['1 flacon(s) en verre brun de 250 ml', 1, 'flacon'],
        ['flacon(s) pressurisé(s) aluminium de 200 dose(s)', 1, 'flacon'],
        ['1 tube(s) aluminium de 2 g', 1, 'tube'],
        ['plaquette(s) aluminium de 10 suppositoire(s)', 10, 'piece'],
        ['1 seringue(s) préremplie(s) de 0,5 ml', null, 'piece'],
    ])('lit le contenu de « %s »', (text, quantity, unit) => {
        expect(getContent(text)).toEqual({ quantity, unit })
    })

    it('relie les deux fichiers et simplifie les noms', () => {
        const noms = [
            '1\tDOLIPRANE 1000 mg, comprimé\tcomprimé',
            '2\tKENDIX 5 POUR CENT, crème\tcrème',
            '3\tNIVESTIM 30 MU/0,5 ml, solution injectable\tsolution',
        ].join('\r\n')
        const boites = [
            '1\t111\tplaquette(s) de 8 comprimé(s)\tx\tx\tx\t3400935955838',
            '2\t222\t1 tube(s) de 2 g\tx\tx\tx\t3400930000001',
            '3\t333\t1 seringue(s)\tx\tx\tx\t3400930000002',
            '9\t444\tsans nom\tx\tx\tx\t3400930000003',
        ].join('\r\n')

        expect(parseOfficiels(noms, boites)).toEqual([
            {
                code: '3400935955838',
                name: 'Doliprane 1000 mg',
                quantity: 8,
                unit: 'comprime',
            },
            {
                code: '3400930000001',
                name: 'Kendix 5 %',
                quantity: 1,
                unit: 'tube',
            },
            {
                code: '3400930000002',
                name: 'Nivestim 30 MU/0,5 ml',
                quantity: null,
                unit: 'piece',
            },
        ])
    })

    it('lit les deux encodages utilisés par le site', () => {
        expect(decode(Buffer.from('comprimé', 'utf8'))).toBe('comprimé')
        expect(decode(Buffer.from('comprimé', 'latin1'))).toBe('comprimé')
    })
})
