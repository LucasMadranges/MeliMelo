import { formatShortDate, shiftMonth } from './month'

interface WeightPoint {
    age: number
    weight: number
}

const DAY = 24 * 60 * 60 * 1000
const DAYS_IN_MONTH = 30.4375

const weightFormatter = new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 2,
})

const getDaysBetween = (start: string, end: string) =>
    Math.round((Date.parse(end) - Date.parse(start)) / DAY)

// Les poids sont en grammes partout, en kilos seulement à l'écran
export const formatWeight = (grams: number) =>
    `${weightFormatter.format(grams / 1000)}\u00a0kg`

export const weightToInput = (grams: number) =>
    String(grams / 1000).replace('.', ',')

export function parseWeight(value: string): number | null {
    const weight = value.replace(/\s|kg/g, '').replace(',', '.')

    if (!/^\d+(\.\d{1,3})?$/.test(weight)) return null

    return Math.round(Number(weight) * 1000) || null
}

// Nombre de mois complets
export function getAgeInMonths(birthDate: string, date: string): number {
    const [birthYear, birthMonth, birthDay] = birthDate.split('-').map(Number)
    const [year, month, day] = date.split('-').map(Number)
    const months = (year! - birthYear!) * 12 + month! - birthMonth!

    return day! < birthDay! ? months - 1 : months
}

// Même calcul que l'API : le 31 devient le dernier jour d'un mois plus court
export function addMonths(date: string, months: number): string {
    const [year, month] = shiftMonth(date.slice(0, 7), months)
        .split('-')
        .map(Number)
    const lastDay = new Date(Date.UTC(year!, month!, 0)).getUTCDate()
    const day = Math.min(Number(date.slice(8)), lastDay)

    return new Date(Date.UTC(year!, month! - 1, day)).toISOString().slice(0, 10)
}

export function formatCatAge(birthDate: string, date: string): string {
    const months = getAgeInMonths(birthDate, date)

    if (months < 1) return "Moins d'un mois"
    if (months < 24) return `${months} mois`

    return `${Math.floor(months / 12)} ans`
}

export function formatCountdown(date: string, today: string): string {
    const days = getDaysBetween(today, date)

    if (days === 0) return "Aujourd'hui"
    if (days === 1) return 'Demain'

    return `${Math.abs(days)} jour${days === -1 ? '' : 's'}`
}

// Précise l'année quand la date est à plus de onze mois
export function formatDateNear(date: string, today: string): string {
    const isFar = Math.abs(getDaysBetween(today, date)) > 330

    return isFar ? formatFullDate(date) : formatShortDate(date)
}

export const formatFullDate = (date: string) =>
    `${formatShortDate(date)} ${date.slice(0, 4)}`

export function formatTime(time: string): string {
    const [hours, minutes] = time.split(':')

    return `${Number(hours)} h${minutes === '00' ? '' : ` ${minutes}`}`
}

export function getDirectionsUrl(address: string, userAgent: string): string {
    const destination = encodeURIComponent(address)

    return /iPhone|iPad|Macintosh/.test(userAgent)
        ? `https://maps.apple.com/?daddr=${destination}`
        : `https://www.google.com/maps/dir/?api=1&destination=${destination}`
}

// Part du poids adulte atteinte à chaque mois : un repère, pas un avis médical
const growth = [
    0.025, 0.11, 0.22, 0.35, 0.48, 0.6, 0.7, 0.8, 0.86, 0.92, 0.95, 0.98, 1,
]

export function getReferenceWeight(age: number, idealWeight: number): number {
    const month = Math.floor(age)

    if (month >= growth.length - 1) return idealWeight

    const part = growth[month]!
    const nextPart = growth[month + 1]!

    return idealWeight * (part + (nextPart - part) * (age - month))
}

const getTicks = (start: number, end: number, step: number) => {
    const first = Math.ceil(start / step)
    const count = Math.floor(end / step) - first + 1

    return Array.from({ length: count }, (_, index) => (first + index) * step)
}

const getStep = (range: number, steps: number[]) =>
    steps.find((step) => range / step <= 6) ?? steps.at(-1)!

export function getWeightChart(
    birthDate: string,
    idealWeight: number | null,
    pesees: { date: string; weight: number }[]
) {
    const points: WeightPoint[] = pesees
        .map(({ date, weight }) => ({
            age: getDaysBetween(birthDate, date) / DAYS_IN_MONTH,
            weight,
        }))
        .filter(({ age }) => age >= 0)
        .sort((a, b) => a.age - b.age)

    const firstAge = Math.floor(points[0]?.age ?? 0)
    const lastAge = Math.ceil(points.at(-1)?.age ?? 0)

    // Un chaton : toute sa première année. Un adulte : au moins six mois
    const isKitten = firstAge < 12
    const start = isKitten ? Math.min(2, firstAge) : firstAge
    const end = Math.max(lastAge, isKitten ? 12 : start + 6)

    const reference: WeightPoint[] = idealWeight
        ? getTicks(start, end, 1).map((age) => ({
              age,
              weight: getReferenceWeight(age, idealWeight),
          }))
        : []

    const kilos = [...points, ...reference].map(({ weight }) => weight / 1000)
    const min = Math.max(0, Math.floor(Math.min(...kilos)) - 1)
    const max = Math.ceil(Math.max(...kilos))

    return {
        points,
        reference,
        start,
        end,
        min,
        max,
        ageTicks: getTicks(
            start,
            end,
            getStep(end - start, [1, 2, 3, 6, 12, 24, 36, 60])
        ),
        weightTicks: getTicks(min, max, getStep(max - min, [1, 2, 5, 10])),
    }
}
