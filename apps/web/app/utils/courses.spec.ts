import { describe, expect, it } from 'vitest'
import { describeEnd, describeRepas, findRayon, groupArticles } from './courses'
import type { Article, RepasPrevu } from './courses.type'

const article = (id: number, change: Partial<Article>): Article => ({
    id,
    name: 'Lait',
    quantity: 1,
    unit: 'l',
    rayon: 'frais',
    checked: false,
    ...change,
})

describe('groupArticles', () => {
    it("range par rayon, dans l'ordre du magasin, panier à part", () => {
        const { rayons, basket } = groupArticles([
            article(1, { rayon: 'autre' }),
            article(2, {}),
            article(3, { rayon: 'fruits-legumes' }),
            article(4, { checked: true }),
            article(5, {}),
        ])

        expect(
            rayons.map(({ label, articles }) => [
                label,
                articles.map(({ id }) => id),
            ])
        ).toEqual([
            ['Fruits et légumes', [3]],
            ['Frais', [2, 5]],
            ['Autre', [1]],
        ])
        expect(basket.map(({ id }) => id)).toEqual([4])
    })
})

describe('findRayon', () => {
    const known = [
        { name: 'Lait', rayon: 'frais' as const },
        { name: 'Sel', rayon: null },
    ]

    it('retrouve le rayon déjà choisi', () => {
        expect(findRayon(known, ' lait ')).toBe('frais')
        expect(findRayon(known, 'Sel')).toBe('autre')
        expect(findRayon(known, 'Pain')).toBe('autre')
    })
})

describe('describeRepas', () => {
    const repas: RepasPrevu = {
        id: 1,
        date: '2027-01-13',
        moment: 'midi',
        servings: 2,
        name: 'Salade',
        photoId: null,
        added: false,
    }

    it('donne le jour, le repas et les personnes', () => {
        expect(describeRepas(repas)).toBe('Mercredi 13, midi · 2 personnes')
        expect(describeRepas({ ...repas, added: true })).toBe(
            'Mercredi 13, midi · 2 personnes · déjà ajouté'
        )
    })
})

describe('describeEnd', () => {
    it.each([
        [
            2,
            8,
            'Les 2 articles du panier seront retirés de la liste. Les 8 autres y restent pour la prochaine fois.',
        ],
        [
            1,
            1,
            "L'article du panier sera retiré de la liste. L'autre y reste pour la prochaine fois.",
        ],
        [3, 0, 'Les 3 articles du panier seront retirés de la liste.'],
    ])('%i dans le panier, %i restants', (basket, left, expected) => {
        expect(describeEnd(basket, left)).toBe(expected)
    })
})
