import type { KnownIngredient, Rayon } from './courses.type'
import { addDays, plural } from './fitness'
import type { Owned, Place, Stock } from './frigo.type'
import { formatShortDate } from './month'
import { formatQuantity } from './recettes'
import type { IngredientUnit } from './recettes.type'

const DAY = 24 * 60 * 60 * 1000
const URGENT_DAYS = 3

export const places: Record<Place, string> = {
    frigo: 'Frigo',
    congelateur: 'Congélateur',
    placards: 'Placards',
}

const placesInside: Record<Place, string> = {
    frigo: 'dans le frigo',
    congelateur: 'au congélateur',
    placards: 'dans les placards',
}

// Endroit proposé tant que personne n'en a choisi un
const rayonPlaces: Record<Rayon, Place | null> = {
    'fruits-legumes': 'frigo',
    frais: 'frigo',
    'viandes-poissons': 'frigo',
    epicerie: 'placards',
    boulangerie: 'placards',
    surgeles: 'congelateur',
    boissons: 'placards',
    maison: null,
    pharmacie: null,
    animaux: null,
    autre: 'placards',
}

export function groupStocks(
    stocks: Stock[],
    filter: Place | 'tout',
    today: string
) {
    const limit = addDays(today, URGENT_DAYS)
    const isUrgent = ({ expiresOn }: Stock) =>
        expiresOn !== null && expiresOn <= limit
    const shown = stocks.filter(
        ({ place }) => filter === 'tout' || place === filter
    )

    return {
        urgent: shown.filter(isUrgent),
        places: (Object.keys(places) as Place[])
            .map((place) => ({
                place,
                label: places[place],
                stocks: shown.filter(
                    (stock) => stock.place === place && !isUrgent(stock)
                ),
            }))
            .filter((group) => group.stocks.length),
    }
}

export function describeExpiry(date: string | null, today: string): string {
    if (!date) return ''

    const days = Math.round((Date.parse(date) - Date.parse(today)) / DAY)

    if (days === -1) return 'date dépassée depuis hier'
    if (days < 0) return `date dépassée depuis ${plural(-days, 'jour')}`
    if (days === 0) return "à manger aujourd'hui"
    if (days === 1) return 'à manger demain'
    if (days <= URGENT_DAYS) return `à manger dans ${days} jours`

    const year = date.slice(0, 4)

    return `jusqu'au ${formatShortDate(date)}${year === today.slice(0, 4) ? '' : ` ${year}`}`
}

export const describeOwned = (stock: Owned[]) =>
    stock
        .map(({ quantity, unit, place }) =>
            [formatQuantity(quantity, unit), placesInside[place]]
                .filter(Boolean)
                .join(' ')
        )
        .join(', ')

export const findOwned = (stocks: Stock[], name: string) =>
    stocks.filter(
        (stock) => stock.name.toLowerCase() === name.trim().toLowerCase()
    )

// Vide pour ce qui ne se range pas dans Frigo, comme la lessive
export function findPlace(
    known: KnownIngredient[],
    name: string
): Place | null {
    const item = known.find(
        (item) => item.name.toLowerCase() === name.trim().toLowerCase()
    )

    return item?.place ?? rayonPlaces[item?.rayon ?? 'autre']
}

const steps: Partial<Record<IngredientUnit, number>> = {
    g: 50,
    ml: 50,
    cl: 10,
    kg: 0.5,
    l: 0.5,
}

export const getStep = (unit: IngredientUnit) => steps[unit] ?? 1

// Un code américain à 12 chiffres s'écrit en Europe avec un 0 devant
export const normalizeCode = (code: string) =>
    code.length === 12 ? `0${code}` : code
