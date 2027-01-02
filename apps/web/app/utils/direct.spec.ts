import { describe, expect, it } from 'vitest'
import * as Y from 'yjs'
import { describePeople, getOthers, moveCaret, replaceText } from './direct'

const person = (id: string, name = id) => ({
    id,
    name,
    photoId: null,
    color: '#6b4a8c',
})

describe('replaceText', () => {
    const replace = (before: string, after: string) => {
        const field = new Y.Doc().getText('title')
        field.insert(0, before)
        const changes: unknown[] = []
        field.observe((event) => changes.push(...event.delta))
        replaceText(field, after)

        return { text: field.toJSON(), changes }
    }

    it.each([
        ['Vacances', 'Vacances à Nice', [{ retain: 8 }, { insert: ' à Nice' }]],
        ['Vacances', 'Vaances', [{ retain: 2 }, { delete: 1 }]],
        ['aa', 'aaa', [{ retain: 2 }, { insert: 'a' }]],
        ['', 'Été', [{ insert: 'Été' }]],
        ['Été', 'Été', []],
    ])('de « %s » à « %s »', (before, after, changes) => {
        expect(replace(before, after)).toEqual({ text: after, changes })
    })

    it('ne coupe pas un émoji en deux', () => {
        expect(replace('Fête 🎁', 'Fête 🎂').text).toBe('Fête 🎂')
    })

    it('réunit deux titres modifiés en même temps', () => {
        const mine = new Y.Doc()
        mine.getText('title').insert(0, 'Vacances')
        const other = new Y.Doc()
        Y.applyUpdate(other, Y.encodeStateAsUpdate(mine))

        replaceText(mine.getText('title'), 'Nos Vacances')
        replaceText(other.getText('title'), 'Vacances à Nice')
        Y.applyUpdate(mine, Y.encodeStateAsUpdate(other))

        expect(mine.getText('title').toJSON()).toBe('Nos Vacances à Nice')
    })
})

describe('moveCaret', () => {
    it.each([
        // L'autre écrit avant, après, puis efface autour du curseur
        ['Nice', 'À Nice', 2, 4],
        ['Nice', 'Nice !', 2, 2],
        ['À Nice', 'Nice', 1, 0],
        ['À Nice', 'Nice', 4, 2],
    ])('de « %s » à « %s »', (before, after, caret, expected) => {
        expect(moveCaret(before, after, caret)).toBe(expected)
    })
})

describe('Personnes sur la page', () => {
    it('garde chaque autre personne une seule fois', () => {
        const states = new Map<number, object>([
            [1, { user: person('moi') }],
            [2, { user: person('alex') }],
            [3, { user: person('alex') }],
            [4, {}],
        ])

        expect(getOthers(states, 'moi')).toEqual([person('alex')])
    })

    it.each([
        [['Alex'], 'Alex est sur cette page'],
        [['Alex', 'Sam'], 'Alex et Sam sont sur cette page'],
    ])('nomme %j', (names, expected) => {
        expect(describePeople(names.map((name) => person(name)))).toBe(expected)
    })
})
