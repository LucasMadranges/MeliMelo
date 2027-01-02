import { addDays, plural } from './fitness'
import { formatMonth, formatShortDate } from './month'
import type {
    Boite,
    BoiteCode,
    Medicament,
    MedicamentUnit,
    Usage,
} from './pharmacie.type'

const SOON_DAYS = 30
const MAX_QUANTITY = 9999

export const medicamentUnits: Record<MedicamentUnit, string> = {
    comprime: 'comprimé',
    gelule: 'gélule',
    sachet: 'sachet',
    ampoule: 'ampoule',
    dose: 'dose',
    flacon: 'flacon',
    tube: 'tube',
    piece: 'pièce',
}

export const usages: Record<Usage, string> = {
    douleur: 'Douleur',
    rhume: 'Rhume',
    allergie: 'Allergie',
    peau: 'Peau',
    digestion: 'Digestion',
    'premiers-soins': 'Premiers soins',
    autre: 'Autre',
}

export const formatContent = (quantity: number | null, unit: MedicamentUnit) =>
    quantity === null ? '' : plural(quantity, medicamentUnits[unit])

// Vide si rien n'est écrit, NaN si ce n'est pas un nombre entier possible
export function parseCount(value: string): number | null {
    const text = value.trim()

    if (!text) return null

    const count = /^\d+$/.test(text) ? Number(text) : NaN

    return count >= 1 && count <= MAX_QUANTITY ? count : NaN
}

// Vide s'il manque la quantité d'une boîte
export const getTotal = (boites: Boite[]): number | null =>
    boites.every(({ quantity }) => quantity !== null)
        ? boites.reduce((total, { quantity }) => total + quantity!, 0)
        : null

export const isUrgent = ({ expiresOn }: Boite, today: string) =>
    expiresOn !== null && expiresOn <= addDays(today, SOON_DAYS)

// Les boîtes arrivent dans l'ordre des dates
const getNextDate = ({ boites }: Medicament) => boites[0]?.expiresOn ?? null

export function groupMedicaments(
    medicaments: Medicament[],
    usage: Usage | 'tout',
    today: string
) {
    const hasUrgent = ({ boites }: Medicament) =>
        boites.some((boite) => isUrgent(boite, today))
    const shown = medicaments.filter(
        ({ usages }) => usage === 'tout' || usages.includes(usage)
    )
    const others = shown.filter((medicament) => !hasUrgent(medicament))

    return {
        urgent: shown
            .filter(hasUrgent)
            .sort((a, b) => getNextDate(a)!.localeCompare(getNextDate(b)!)),
        low: others.filter(({ isLow }) => isLow),
        others: others.filter(({ isLow }) => !isLow),
    }
}

export function describeExpiry(date: string | null, today: string): string {
    if (!date) return ''

    const isMonthEnd = addDays(date, 1).endsWith('-01')
    const isThisYear = date.slice(0, 4) === today.slice(0, 4)
    const month = formatMonth(date.slice(0, 7)).toLowerCase()
    const day = `${formatShortDate(date)}${isThisYear ? '' : ` ${date.slice(0, 4)}`}`

    if (date === addDays(today, -1)) return 'Périmé depuis hier'
    if (date < today) return `Périmé depuis ${isMonthEnd ? month : `le ${day}`}`
    if (date === today) return "Périme aujourd'hui"

    if (date <= addDays(today, SOON_DAYS)) {
        return isMonthEnd && date.slice(0, 7) === today.slice(0, 7)
            ? 'Périme à la fin du mois'
            : `Périme le ${day}`
    }

    return isMonthEnd ? `Jusqu'à ${month}` : `Jusqu'au ${day}`
}

export function describeMedicament(
    medicament: Medicament,
    today: string
): string {
    const { boites, isLow, isOrdered } = medicament
    const urgent = boites.find((boite) => isUrgent(boite, today))
    const low = boites.length ? 'il en reste peu' : "il n'y en a plus"
    const text = [
        urgent || !isLow ? describeExpiry(getNextDate(medicament), today) : '',
        isLow ? low : '',
        isLow && isOrdered ? 'dans les courses' : '',
    ]
        .filter(Boolean)
        .join(' · ')

    return text.charAt(0).toUpperCase() + text.slice(1)
}

export function describeStock({
    boites,
    isLow,
    isOrdered,
}: Medicament): string {
    const total = getTotal(boites)
    const left = total === null ? '' : `Il en reste ${total}`

    return [
        boites.length ? left : "Il n'y en a plus",
        isLow && isOrdered ? 'ajouté aux courses' : '',
    ]
        .filter(Boolean)
        .join(', ')
}

// Longueur des informations du code carré. Les autres, comme le numéro de
// lot, vont jusqu'au séparateur
const fixedLengths: Record<string, number> = {
    '01': 14,
    '11': 6,
    '15': 6,
    '17': 6,
}
const SEPARATOR = '\x1d'

// AAMMJJ, où le jour 00 veut dire la fin du mois
function parseExpiry(value: string | undefined): string | null {
    const [, year, month, day] = /^(\d\d)(\d\d)(\d\d)$/.exec(value ?? '') ?? []

    if (!year || Number(month) < 1 || Number(month) > 12) return null

    const date = new Date(
        day === '00'
            ? Date.UTC(2000 + Number(year), Number(month), 0)
            : Date.UTC(2000 + Number(year), Number(month) - 1, Number(day))
    )

    return date.getUTCDate() === Number(day) || day === '00'
        ? date.toISOString().slice(0, 10)
        : null
}

export function parseBoiteCode(text: string): BoiteCode | null {
    const values = new Map<string, string>()
    let rest = text

    while (rest) {
        if (rest.startsWith(SEPARATOR)) {
            rest = rest.slice(1)
            continue
        }

        const key = rest.slice(0, 2)
        const separator = rest.indexOf(SEPARATOR)
        const end = fixedLengths[key]
            ? 2 + fixedLengths[key]
            : separator === -1
              ? rest.length
              : separator

        values.set(key, rest.slice(2, end))
        rest = rest.slice(end)
    }

    const code = values.get('01')

    return code && /^\d{14}$/.test(code)
        ? {
              // Le numéro écrit sur la boîte a 13 chiffres
              code: code.replace(/^0/, ''),
              expiresOn: parseExpiry(values.get('17')),
          }
        : null
}
