import type * as Y from 'yjs'

// Personne qui a la page ouverte, telle que les autres la voient
export interface Person {
    id: string
    // Prénom
    name: string
    photoId: number | null
    color: string
}

// Sans rouge, réservé aux erreurs
const colors = ['#6b4a8c', '#2f5d8c', '#a35f0c']

// Toujours la même couleur pour une personne
export const getPersonColor = (id: string) =>
    colors[
        [...id].reduce((sum, letter) => sum + letter.codePointAt(0)!, 0) %
            colors.length
    ]!

// Partie du texte qui a changé. Signe par signe, pour ne pas couper un émoji
function getChange(before: string, after: string) {
    const [old, next] = [[...before], [...after]]
    const shortest = Math.min(old.length, next.length)
    let start = 0
    let end = 0

    while (start < shortest && old[start] === next[start]) start++
    while (end < shortest - start && old.at(-1 - end) === next.at(-1 - end)) {
        end++
    }

    return {
        start: old.slice(0, start).join('').length,
        removed: old.slice(start, old.length - end).join('').length,
        added: next.slice(start, next.length - end).join(''),
    }
}

// Ne touche qu'à ce qui a changé, pour garder ce que l'autre écrit à côté
export function replaceText(field: Y.Text, text: string): void {
    const { start, removed, added } = getChange(field.toJSON(), text)

    field.doc!.transact(() => {
        if (removed) field.delete(start, removed)
        if (added) field.insert(start, added)
    })
}

// Garde le curseur devant la même lettre quand l'autre modifie le texte
export function moveCaret(before: string, after: string, caret: number) {
    const { start, removed, added } = getChange(before, after)

    if (caret <= start) return caret

    return Math.max(start, caret - removed) + added.length
}

// Les autres personnes, même avec plusieurs appareils
export function getOthers(
    states: Map<number, { user?: Person }>,
    me?: string
): Person[] {
    const people = new Map<string, Person>()

    for (const { user } of states.values()) {
        if (user && user.id !== me) people.set(user.id, user)
    }

    return [...people.values()]
}

export function describePeople(people: Person[]): string {
    const names = new Intl.ListFormat('fr').format(
        people.map(({ name }) => name)
    )

    return `${names} ${people.length > 1 ? 'sont' : 'est'} sur cette page`
}
