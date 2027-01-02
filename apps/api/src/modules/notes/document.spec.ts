import { describe, expect, it } from 'vitest'
import * as Y from 'yjs'
import type { ContentNode, PageContent } from './content'
import { readDocument, toDocument } from './document'

const text = (value: string, ...marks: ContentNode['marks'] & object) => ({
    type: 'text',
    text: value,
    ...(marks.length && { marks }),
})
const paragraph = (...content: ContentNode[]) => ({
    type: 'paragraph',
    content,
})

describe('Document partagé', () => {
    it('garde toute la mise en forme', () => {
        const content: PageContent = {
            type: 'doc',
            content: [
                {
                    type: 'heading',
                    attrs: { level: 2 },
                    content: [text('Le ferry')],
                },
                paragraph(
                    text('Départ '),
                    text('8 h', { type: 'bold' }, { type: 'italic' }),
                    { type: 'hardBreak' },
                    text('site', {
                        type: 'link',
                        attrs: { href: 'https://a.fr' },
                    })
                ),
                {
                    type: 'taskList',
                    content: [
                        {
                            type: 'taskItem',
                            attrs: { checked: true },
                            content: [paragraph(text('Billets'))],
                        },
                    ],
                },
                { type: 'photo', attrs: { photoId: 4 } },
                { type: 'horizontalRule' },
                paragraph(text('Fin')),
            ],
        }

        const page = readDocument(toDocument('Vacances', content))

        expect(page).toEqual({ title: 'Vacances', content })
    })

    it('oublie les lignes vides de la fin, mais en garde une', () => {
        const empty = { type: 'paragraph' }

        expect(
            readDocument(
                toDocument('', {
                    type: 'doc',
                    content: [paragraph(text('a')), empty, empty],
                })
            ).content.content
        ).toEqual([paragraph(text('a'))])
        expect(readDocument(new Y.Doc()).content.content).toEqual([empty])
    })

    it('raccourcit un titre trop long', () => {
        const document = toDocument(` ${'a'.repeat(300)} `, {
            type: 'doc',
            content: [],
        })

        expect(readDocument(document).title).toBe('a'.repeat(200))
    })
})
