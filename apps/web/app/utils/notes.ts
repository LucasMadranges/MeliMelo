import type { JSONContent } from '@tiptap/vue-3'
import type { NotePage } from './notes.type'
import { addDays } from './fitness'
import { formatDateNear, formatFullDate } from './animaux'
import { formatAge } from './weather'

export const getTitle = ({ title }: { title: string }) => title || 'Sans titre'

export const getSpaceName = ({ isPrivate }: { isPrivate: boolean }) =>
    isPrivate ? 'Mes notes' : 'Nos notes'

// Garde le dernier émoji écrit, même composé de plusieurs signes
export function lastEmoji(text: string): string {
    const letters = [...new Intl.Segmenter('fr').segment(text)]

    return (
        letters
            .map(({ segment }) => segment)
            .findLast((letter) =>
                /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(
                    letter
                )
            ) ?? ''
    )
}

export const getSubPages = (pages: NotePage[], parentId: number | null) =>
    pages.filter((page) => page.parentId === parentId)

// La page et tout ce qu'elle contient
export const getTree = (pages: NotePage[], id: number): NotePage[] => [
    ...pages.filter((page) => page.id === id),
    ...getSubPages(pages, id).flatMap((page) => getTree(pages, page.id)),
]

// Pages où ranger une page, dans l'ordre de la liste et décalées selon leur niveau
export function getDestinations(
    pages: NotePage[],
    moved: NotePage,
    parentId: number | null = null,
    level = 0
): { page: NotePage; level: number }[] {
    return getSubPages(pages, parentId)
        .filter(
            (page) => page.id !== moved.id && page.isPrivate === moved.isPrivate
        )
        .flatMap((page) => [
            { page, level },
            ...getDestinations(pages, moved, page.id, level + 1),
        ])
}

const toLocalDate = (timestamp: string) =>
    new Date(timestamp).toLocaleDateString('sv-SE', {
        timeZone: 'Europe/Paris',
    })

export function describeUpdate(
    { updatedAt, updatedBy, isPrivate }: NotePage,
    today: string
): string {
    const date = toLocalDate(updatedAt)
    const author = updatedBy && !isPrivate ? ` par ${updatedBy}` : ''

    if (date === today) return `Modifié aujourd'hui${author}`
    if (date === addDays(today, -1)) return `Modifié hier${author}`

    return `Modifié le ${formatFullDate(date)}${author}`
}

// Pour l'accueil : plus précis le jour même
export function describeRecent(editedAt: string, now: number): string {
    const date = toLocalDate(editedAt)
    const today = toLocalDate(new Date(now).toISOString())

    if (date === today) {
        return `Modifiée ${formatAge(now - Date.parse(editedAt))}`
    }
    if (date === addDays(today, -1)) return 'Modifiée hier'

    return `Modifiée le ${formatDateNear(date, today)}`
}

// Adresse complète d'un lien, ou rien si elle n'est pas valable
export function toHref(text: string): string | null {
    const address = text.trim()

    if (!address || /\s/.test(address)) return null
    if (/^(https?:\/\/|mailto:|tel:)./i.test(address)) return address
    if (/^[^@:/]+@[^@:/]+\.[^@:/]+$/.test(address)) return `mailto:${address}`
    // Un autre type de lien, comme « javascript: », pourrait être dangereux
    if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(address)) return null

    return `https://${address}`
}

// Liste affichée, avec les sous-pages des pages dépliées
export function getVisiblePages(
    pages: NotePage[],
    isPrivate: boolean,
    openIds: number[],
    parentId: number | null = null,
    level = 0
): { page: NotePage; level: number; hasSubPages: boolean }[] {
    return getSubPages(pages, parentId)
        .filter((page) => page.isPrivate === isPrivate)
        .flatMap((page) => [
            {
                page,
                level,
                hasSubPages: getSubPages(pages, page.id).length > 0,
            },
            ...(openIds.includes(page.id)
                ? getVisiblePages(pages, isPrivate, openIds, page.id, level + 1)
                : []),
        ])
}

// L'éditeur ajoute une ligne vide à la fin : ce n'est pas une modification
export function trimContent(content: JSONContent): JSONContent {
    const blocks = [...(content.content ?? [])]

    while (
        blocks.length > 1 &&
        blocks.at(-1)!.type === 'paragraph' &&
        !blocks.at(-1)!.content
    ) {
        blocks.pop()
    }

    return { ...content, content: blocks }
}

const sortFields = (_key: string, value: unknown) =>
    value && typeof value === 'object' && !Array.isArray(value)
        ? Object.fromEntries(
              Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1))
          )
        : value

// La base de données ne garde pas l'ordre des champs
export const isSameContent = (first?: JSONContent, second?: JSONContent) =>
    JSON.stringify(first, sortFields) === JSON.stringify(second, sortFields)
