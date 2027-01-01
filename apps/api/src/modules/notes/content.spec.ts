import { describe, expect, it } from 'vitest'
import { findExtract, getPhotoIds, getText } from './content'

const paragraph = (...texts: string[]) => ({
    type: 'paragraph',
    content: texts.map((text) => ({ type: 'text', text })),
})

describe('getText', () => {
    it('garde les mots entiers et sépare les blocs', () => {
        const content = {
            type: 'doc',
            content: [
                paragraph('Réser', 'ver'),
                {
                    type: 'bulletList',
                    content: [
                        { type: 'listItem', content: [paragraph('Ferry')] },
                        { type: 'listItem', content: [paragraph('Maison')] },
                    ],
                },
                { type: 'horizontalRule' },
            ],
        }

        expect(getText(content)).toBe('Réserver\nFerry\nMaison')
    })
})

describe('getPhotoIds', () => {
    it('trouve les photos, même dans un encadré', () => {
        const photo = (photoId: unknown) => ({
            type: 'photo',
            attrs: { photoId },
        })

        expect(
            getPhotoIds({
                type: 'doc',
                content: [
                    photo(4),
                    { type: 'encadre', content: [photo(7), photo(4)] },
                    photo('8'),
                    photo(null),
                ],
            })
        ).toEqual([4, 7])
    })
})

describe('findExtract', () => {
    it('cherche sans accents ni majuscules, et coupe autour', () => {
        const text = `${'avant '.repeat(20)}Le cœur de l'Été ${'après '.repeat(20)}`
        const extract = findExtract(text, 'COEUR de l’ete'.replace('’', "'"))

        expect(extract).toMatch(/^….*Le cœur de l'Été.*…$/)
        expect(extract!.length).toBeLessThan(110)
        expect(findExtract('Ferry', 'ferry')).toBe('Ferry')
        expect(findExtract('Ferry', 'train')).toBeNull()
    })
})
