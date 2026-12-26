import { describe, expect, it } from 'vitest'
import {
    describePlat,
    filterPlats,
    formatInput,
    formatQuantity,
    formatWeekDay,
    getItemError,
    getPlanningDays,
    getTotalTime,
    parseQuantity,
    scaleQuantity,
    suggestIngredients,
} from './recettes'
import type { Plat } from './recettes.type'

const plat = (change: Partial<Plat>): Plat => ({
    id: 1,
    name: 'Pâtes à la tomate',
    category: 'plat',
    servings: 4,
    prepMinutes: 10,
    cookMinutes: 15,
    favorite: false,
    photoId: null,
    ingredients: [],
    etapes: [],
    ...change,
})

describe('formatQuantity', () => {
    it.each([
        [400, 'g', '400\u00a0g'],
        [1.5, 'kg', '1,5\u00a0kg'],
        [2, 'piece', '2'],
        [3, 'cuillere-soupe', '3\u00a0c. à soupe'],
        [1, 'pincee', '1\u00a0pincée'],
        [2, 'pincee', '2\u00a0pincées'],
        [null, 'g', ''],
    ] as const)('%s %s', (quantity, unit, expected) => {
        expect(formatQuantity(quantity, unit)).toBe(expected)
    })
})

describe('parseQuantity', () => {
    it.each([
        ['400', 400],
        [' 1,5 ', 1.5],
        ['0.25', 0.25],
        ['1/2', 0.5],
        ['', null],
        ['  ', null],
        // Mal écrites : refusées ensuite, au lieu d'être oubliées
        ['beaucoup', 0],
        ['-2', 0],
        ['1/0', 0],
    ])('%j', (value, expected) => {
        expect(parseQuantity(value)).toBe(expected)
    })
})

describe('formulaire', () => {
    it('remet la quantité comme on l’écrit', () => {
        expect(formatInput(1.5)).toBe('1,5')
        expect(formatInput(null)).toBe('')
        expect(formatInput()).toBe('')
    })

    it.each([
        ['', 1, 'Le nom est obligatoire'],
        ['Lait', 0, "La quantité n'est pas valide"],
        ['Lait', 100_001, "La quantité n'est pas valide"],
        ['Lait', null, ''],
        ['Lait', 100_000, ''],
    ])('%j, %j', (name, quantity, expected) => {
        expect(getItemError(name, quantity)).toBe(expected)
    })
})

describe('scaleQuantity', () => {
    it('suit le nombre de personnes', () => {
        expect(scaleQuantity(400, 4, 2)).toBe(200)
        expect(scaleQuantity(1, 4, 6)).toBe(1.5)
        expect(scaleQuantity(null, 4, 6)).toBeNull()
    })

    it('arrondit sans jamais tomber à zéro', () => {
        expect(scaleQuantity(500, 3, 2)).toBe(333)
        expect(scaleQuantity(1, 3, 1)).toBe(0.33)
        expect(scaleQuantity(0.01, 50, 1)).toBe(0.01)
    })

    it('garde la quantité écrite pour le nombre de personnes du plat', () => {
        expect(scaleQuantity(12.75, 4, 4)).toBe(12.75)
    })
})

describe('describePlat', () => {
    it('additionne les temps renseignés', () => {
        expect(getTotalTime(plat({}))).toBe('25\u00a0min')
        expect(getTotalTime(plat({ cookMinutes: 55 }))).toBe('1\u00a0h\u00a005')
        expect(getTotalTime(plat({ prepMinutes: null }))).toBe('15\u00a0min')
        expect(
            getTotalTime(plat({ prepMinutes: null, cookMinutes: null }))
        ).toBe('')
    })

    it('décrit les temps et la catégorie', () => {
        expect(describePlat(plat({}))).toBe(
            'Préparation 10\u00a0min · Cuisson 15\u00a0min · Plat'
        )
        expect(
            describePlat(
                plat({ prepMinutes: 0, cookMinutes: null, category: 'dessert' })
            )
        ).toBe('Dessert')
    })
})

describe('filterPlats', () => {
    const plats = [
        plat({
            id: 1,
            ingredients: [{ name: 'Bœuf haché', quantity: null, unit: 'g' }],
        }),
        plat({ id: 2, name: 'Crème brûlée', category: 'dessert' }),
        plat({ id: 3, name: 'Soupe', category: 'entree', favorite: true }),
    ]
    const search = (query: string, filter: 'tous' | 'favoris' | 'dessert') =>
        filterPlats(plats, query, filter).map(({ id }) => id)

    it('cherche dans les noms et les ingrédients, sans les accents', () => {
        expect(search('', 'tous')).toEqual([1, 2, 3])
        expect(search(' CREME ', 'tous')).toEqual([2])
        expect(search('boeuf', 'tous')).toEqual([1])
    })

    it('combine la recherche et le filtre', () => {
        expect(search('', 'favoris')).toEqual([3])
        expect(search('', 'dessert')).toEqual([2])
        expect(search('soupe', 'dessert')).toEqual([])
    })
})

describe('suggestIngredients', () => {
    const names = ['Ail', 'Pâtes', 'Tomates', 'Tomates cerises']

    it('propose les ingrédients déjà utilisés', () => {
        expect(suggestIngredients(names, 'toma')).toEqual([
            'Tomates',
            'Tomates cerises',
        ])
        expect(suggestIngredients(names, 'pate')).toEqual(['Pâtes'])
    })

    it('ne propose rien sans texte, ni le nom déjà écrit', () => {
        expect(suggestIngredients(names, ' ')).toEqual([])
        expect(suggestIngredients(names, 'Tomates')).toEqual([
            'Tomates cerises',
        ])
    })
})

describe('planning', () => {
    it('cache les jours passés de la semaine en cours seulement', () => {
        expect(getPlanningDays('2027-01-11', '2027-01-16')).toEqual([
            '2027-01-16',
            '2027-01-17',
        ])
        expect(getPlanningDays('2027-01-18', '2027-01-16')).toHaveLength(7)
        expect(getPlanningDays('2027-01-04', '2027-01-16')).toHaveLength(7)
    })

    it('nomme les jours', () => {
        expect(formatWeekDay('2027-01-13', '2027-01-13')).toBe(
            "Mercredi 13, aujourd'hui"
        )
        expect(formatWeekDay('2027-02-01', '2027-01-13')).toBe('Lundi 1er')
    })
})
