import { addDays, formatDuration, getWeek } from './fitness'
import { formatDay } from './month'
import type {
    IngredientUnit,
    Moment,
    Plat,
    PlatCategory,
    PlatFilter,
} from './recettes.type'

export const categories: Record<PlatCategory, string> = {
    entree: 'Entrée',
    plat: 'Plat',
    dessert: 'Dessert',
}

export const moments: Record<Moment, string> = {
    midi: 'Midi',
    soir: 'Soir',
}

export const units: Record<IngredientUnit, string> = {
    piece: 'pièce',
    g: 'g',
    kg: 'kg',
    ml: 'ml',
    cl: 'cl',
    l: 'L',
    'cuillere-soupe': 'c. à soupe',
    'cuillere-cafe': 'c. à café',
    pincee: 'pincée',
}

const quantityFormatter = new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 2,
})

const weekdayFormatter = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    timeZone: 'UTC',
})

export function formatQuantity(
    quantity: number | null,
    unit: IngredientUnit
): string {
    if (quantity === null) return ''

    const value = quantityFormatter.format(quantity)

    if (unit === 'piece') return value

    const plural = unit === 'pincee' && quantity >= 2 ? 's' : ''

    return `${value}\u00a0${units[unit]}${plural}`
}

// Vide : à volonté. Mal écrite : 0, refusée ensuite au lieu d'être oubliée
export function parseQuantity(value: string): number | null {
    const text = value.trim().replace(',', '.')

    if (!text) return null

    const [, top, bottom] = /^(\d+)\/(\d+)$/.exec(text) ?? []
    const quantity = top ? Number(top) / Number(bottom) : Number(text)

    return Number.isFinite(quantity) && quantity > 0
        ? Math.round(quantity * 100) / 100
        : 0
}

export const formatInput = (quantity?: number | null) =>
    quantity?.toString().replace('.', ',') ?? ''

export function getItemError(name: string, quantity: number | null): string {
    if (!name) return 'Le nom est obligatoire'

    return quantity === 0 || Number(quantity) > 100_000
        ? "La quantité n'est pas valide"
        : ''
}

export function scaleQuantity(
    quantity: number | null,
    from: number,
    to: number
): number | null {
    if (quantity === null || from === to) return quantity

    const scaled = (quantity * to) / from

    // Inutile de peser 333,33 g
    return scaled >= 100
        ? Math.round(scaled)
        : Math.max(0.01, Math.round(scaled * 100) / 100)
}

const formatMinutes = (minutes: number | null) =>
    minutes ? formatDuration(minutes * 60) : ''

export const getTotalTime = ({ prepMinutes, cookMinutes }: Plat) =>
    formatMinutes((prepMinutes ?? 0) + (cookMinutes ?? 0))

export const describePlat = ({ prepMinutes, cookMinutes, category }: Plat) =>
    [
        prepMinutes ? `Préparation ${formatMinutes(prepMinutes)}` : '',
        cookMinutes ? `Cuisson ${formatMinutes(cookMinutes)}` : '',
        categories[category],
    ]
        .filter(Boolean)
        .join(' · ')

// « Crème » et « creme » se valent dans une recherche
export const simplify = (text: string) =>
    text
        .trim()
        .toLowerCase()
        .replaceAll('œ', 'oe')
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')

export function filterPlats(
    plats: Plat[],
    query: string,
    filter: PlatFilter = 'tous'
): Plat[] {
    const text = simplify(query)

    return plats.filter((plat) => {
        const isKept =
            filter === 'tous' ||
            (filter === 'favoris' ? plat.favorite : plat.category === filter)

        return (
            isKept &&
            [plat.name, ...plat.ingredients.map(({ name }) => name)].some(
                (name) => simplify(name).includes(text)
            )
        )
    })
}

export function suggestIngredients(names: string[], query: string): string[] {
    const text = simplify(query)

    if (!text) return []

    return names
        .filter(
            (name) =>
                simplify(name).includes(text) &&
                name.toLowerCase() !== query.trim().toLowerCase()
        )
        .slice(0, 4)
}

// Les jours passés ne servent plus dans la semaine en cours
export function getPlanningDays(start: string, today: string): string[] {
    const days = Array.from({ length: 7 }, (_, index) => addDays(start, index))

    return getWeek(today).start === start
        ? days.filter((day) => day >= today)
        : days
}

export function formatWeekDay(date: string, today?: string): string {
    const day = new Date(date)
    const weekday = weekdayFormatter.format(day)
    const label = `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${formatDay(day.getUTCDate())}`

    return date === today ? `${label}, aujourd'hui` : label
}
