// Contenu d'une page, tel que l'éditeur Tiptap l'enregistre
export interface ContentNode {
    type: string
    text?: string
    marks?: { type: string; attrs?: Record<string, unknown> }[]
    attrs?: Record<string, unknown>
    content?: ContentNode[]
}

export type PageContent = ContentNode & { type: 'doc' }

const EXTRACT_MARGIN = 40

export const emptyContent = (): PageContent => ({
    type: 'doc',
    content: [{ type: 'paragraph' }],
})

export function getText({ text, content = [] }: ContentNode): string {
    if (text !== undefined) return text

    // Les morceaux d'une même phrase se suivent, les blocs sont séparés
    const isSentence = content.some((node) => node.text !== undefined)

    return content
        .map(getText)
        .filter(Boolean)
        .join(isSentence ? '' : '\n')
}

export function getPhotoIds(node: ContentNode): number[] {
    const photoId = node.type === 'photo' ? node.attrs?.photoId : null
    const ids = [
        ...(Number.isInteger(photoId) ? [photoId as number] : []),
        ...(node.content ?? []).flatMap(getPhotoIds),
    ]

    return [...new Set(ids)]
}

// « Crème » et « creme » se valent dans une recherche
export const simplify = (text: string) =>
    text
        .toLowerCase()
        .replaceAll('œ', 'oe')
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')

// Passage du texte qui contient la recherche, avec quelques mots autour
export function findExtract(text: string, query: string): string | null {
    const searched = simplify(query.trim())
    // Lettre par lettre : « œ » en devient deux, les places se décalent
    const letters = [...text]
    const places = letters.flatMap((letter, place) =>
        [...simplify(letter)].map(() => place)
    )
    const found = letters.map(simplify).join('').indexOf(searched)

    if (found === -1 || !searched) return null

    const first = places[found]
    const last = places[found + searched.length - 1]
    const start = Math.max(0, first - EXTRACT_MARGIN)
    const end = Math.min(letters.length, last + 1 + EXTRACT_MARGIN)
    const extract = letters.slice(start, end).join('').replace(/\s+/g, ' ')

    return `${start ? '…' : ''}${extract.trim()}${end < letters.length ? '…' : ''}`
}
