import type {
    medicamentsOfficiels,
    medicamentUnit,
} from '../../database/schema'

type Unit = (typeof medicamentUnit.enumValues)[number]
type Officiel = Omit<typeof medicamentsOfficiels.$inferInsert, 'importedAt'>

const MAX_NAME = 60

// « 2 plaquettes de 20 comprimés » : on compte ce qu'il y a dedans
const contents: [RegExp, Unit][] = [
    [/^(?:comprimé|lyophilisat)/, 'comprime'],
    [/^(?:gélule|capsule)/, 'gelule'],
    [/^(?:suppositoire|pastille|gomme|ovule)/, 'piece'],
]

// « 8 sachets de 4 g » : on compte les sachets
const containers: [RegExp, Unit][] = [
    [/^sachet/, 'sachet'],
    [/^ampoule/, 'ampoule'],
    [/^récipient\S* unidose/, 'dose'],
    [/^flacon/, 'flacon'],
    [/^tube/, 'tube'],
]

const findUnit = (units: [RegExp, Unit][], text: string) =>
    units.find(([pattern]) => pattern.test(text))?.[1]

export function getContent(presentation: string): {
    quantity: number | null
    unit: Unit
} {
    const [, count, container] = /^(?:(\d+)\s+)?(.*)$/.exec(presentation)!
    const packs = Number(count ?? 1)

    for (const [, amount, content] of container.matchAll(
        / de (\d+)\s+(\p{L}+)/gu
    )) {
        const unit = findUnit(contents, content)

        if (unit) return { quantity: packs * Number(amount), unit }
    }

    const unit = findUnit(containers, container)

    return unit ? { quantity: packs, unit } : { quantity: null, unit: 'piece' }
}

// « DOLIPRANE 1000 mg, comprimé » devient « Doliprane 1000 mg »
const getName = (denomination: string) =>
    denomination
        .split(', ')[0]
        .replace(/ POUR CENT/g, ' %')
        .replace(
            /\p{Lu}{4,}/gu,
            (word) => word[0] + word.slice(1).toLowerCase()
        )
        .trim()
        .slice(0, MAX_NAME)
        .trim()

const getRows = (file: string) =>
    file.split(/\r?\n/).map((line) => line.split('\t'))

// Les noms sont dans un fichier, les codes des boîtes dans l'autre
export function parseOfficiels(noms: string, boites: string): Officiel[] {
    const names = new Map(
        getRows(noms).map(([id, name]) => [id, name && getName(name)])
    )

    return getRows(boites).flatMap(([id, , presentation, , , , code]) => {
        const name = names.get(id)

        return name && /^\d{13}$/.test(code)
            ? [{ code, name, ...getContent(presentation) }]
            : []
    })
}

// Le site mélange les deux encodages
export function decode(file: Uint8Array): string {
    try {
        return new TextDecoder('utf-8', { fatal: true }).decode(file)
    } catch {
        return new TextDecoder('windows-1252').decode(file)
    }
}
