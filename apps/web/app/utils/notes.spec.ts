import { describe, expect, it } from 'vitest'
import {
    describeRecent,
    describeUpdate,
    getDestinations,
    getSubPages,
    getTitle,
    getTree,
    getVisiblePages,
    trimContent,
    isSameContent,
    lastEmoji,
    toHref,
} from './notes'
import type { NotePage } from './notes.type'

const page = (
    id: number,
    parentId: number | null = null,
    isPrivate = false
): NotePage => ({
    id,
    parentId,
    title: `Page ${id}`,
    icon: null,
    isPrivate,
    updatedAt: '2027-01-01T10:00:00.000Z',
    updatedBy: 'Alice',
})

// 1 > 2 > 3, 4, et 5 chez soi
const pages = [page(1), page(2, 1), page(3, 2), page(4), page(5, null, true)]

describe('arborescence', () => {
    it('trouve les sous-pages directes et toutes celles du dessous', () => {
        expect(getSubPages(pages, 1).map(({ id }) => id)).toEqual([2])
        expect(getSubPages(pages, null)).toHaveLength(3)
        expect(getTree(pages, 1).map(({ id }) => id)).toEqual([1, 2, 3])
    })

    it('propose les pages du même espace, sauf elle et ses sous-pages', () => {
        const ids = (id: number) =>
            getDestinations(
                pages,
                pages.find((item) => item.id === id)!
            ).map((item) => [item.page.id, item.level])

        expect(ids(1)).toEqual([[4, 0]])
        expect(ids(4)).toEqual([
            [1, 0],
            [2, 1],
            [3, 2],
        ])
        expect(ids(5)).toEqual([])
    })
})

describe('getVisiblePages', () => {
    it('montre seulement les sous-pages dépliées de l’espace', () => {
        const show = (open: number[], isPrivate = false) =>
            getVisiblePages(pages, isPrivate, open).map(
                ({ page: { id }, level }) => [id, level]
            )

        expect(show([])).toEqual([
            [1, 0],
            [4, 0],
        ])
        expect(show([1])).toEqual([
            [1, 0],
            [2, 1],
            [4, 0],
        ])
        expect(show([], true)).toEqual([[5, 0]])
        expect(getVisiblePages(pages, false, [])[0]!.hasSubPages).toBe(true)
    })
})

describe('trimContent', () => {
    const text = {
        type: 'paragraph',
        content: [{ type: 'text', text: 'a' }],
    }

    it('retire les lignes vides de la fin, mais en garde une', () => {
        const empty = { type: 'paragraph' }

        expect(
            trimContent({ type: 'doc', content: [empty, text, empty, empty] })
        ).toEqual({ type: 'doc', content: [empty, text] })
        expect(trimContent({ type: 'doc', content: [empty, empty] })).toEqual({
            type: 'doc',
            content: [empty],
        })
    })
})

describe('isSameContent', () => {
    it("ignore l'ordre des champs, que la base change", () => {
        const link = { type: 'link', attrs: { href: 'a', rel: null } }
        const text = { type: 'text', text: 'a', marks: [link] }

        expect(
            isSameContent(
                { type: 'doc', content: [text] },
                {
                    content: [
                        {
                            marks: [
                                {
                                    attrs: { rel: null, href: 'a' },
                                    type: 'link',
                                },
                            ],
                            text: 'a',
                            type: 'text',
                        },
                    ],
                    type: 'doc',
                }
            )
        ).toBe(true)
        expect(
            isSameContent(
                { type: 'doc', content: [text] },
                { type: 'doc', content: [{ ...text, text: 'b' }] }
            )
        ).toBe(false)
        expect(isSameContent(undefined, { type: 'doc' })).toBe(false)
    })
})

describe('textes', () => {
    it('nomme une page sans titre', () => {
        expect(getTitle({ title: '' })).toBe('Sans titre')
        expect(getTitle({ title: 'Été' })).toBe('Été')
    })

    it.each([
        ['2027-01-01T10:00:00+01:00', "Modifié aujourd'hui par Alice"],
        ['2026-12-31T23:30:00+01:00', 'Modifié hier par Alice'],
        ['2026-12-12T10:00:00+01:00', 'Modifié le 12 décembre 2026 par Alice'],
    ])('décrit la modification du %s', (date, expected) => {
        const updated = { ...page(1), updatedAt: new Date(date).toISOString() }

        expect(describeUpdate(updated, '2027-01-01')).toBe(expected)
    })

    it('ne nomme personne dans une page privée', () => {
        const own = {
            ...page(1, null, true),
            updatedAt: new Date('2027-01-01T10:00:00+01:00').toISOString(),
        }

        expect(describeUpdate(own, '2027-01-01')).toBe("Modifié aujourd'hui")
    })
})

describe('describeRecent', () => {
    it.each([
        ['2027-01-12T09:50:00Z', 'Modifiée il y a 10 min'],
        ['2027-01-12T07:00:00Z', 'Modifiée il y a 3 h'],
        ['2027-01-11T22:30:00Z', 'Modifiée hier'],
        ['2027-01-09T10:00:00Z', 'Modifiée le 9 janvier'],
    ])('décrit %s', (updatedAt, expected) => {
        expect(
            describeRecent(updatedAt, Date.parse('2027-01-12T10:00:00Z'))
        ).toBe(expected)
    })
})

describe('toHref', () => {
    it.each([
        ['exemple.fr', 'https://exemple.fr'],
        [' https://exemple.fr/a ', 'https://exemple.fr/a'],
        ['http://exemple.fr', 'http://exemple.fr'],
        ['mailto:a@b.fr', 'mailto:a@b.fr'],
        ['a@b.fr', 'mailto:a@b.fr'],
        ['tel:0102030405', 'tel:0102030405'],
        ['javascript:alert(1)', null],
        ['data:text/html,a', null],
        ['deux mots', null],
        ['', null],
    ])('%j devient %j', (text, expected) => {
        expect(toHref(text)).toBe(expected)
    })
})

describe('lastEmoji', () => {
    it.each([
        ['🏖️', '🏖️'],
        ['🏖️🎁', '🎁'],
        ['👩‍👧', '👩‍👧'],
        ['🇫🇷', '🇫🇷'],
        ['a🎁b', '🎁'],
        ['abc 12', ''],
    ])('%s devient %s', (text, expected) => {
        expect(lastEmoji(text)).toBe(expected)
    })
})
