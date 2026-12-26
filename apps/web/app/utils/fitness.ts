import { parseWeight } from './animaux'
import type {
    Activite,
    ActiviteKind,
    ParametresFitness,
    Programme,
    ProgrammeExercice,
    Zone,
} from './fitness.type'
import { formatPeriod } from './month'

const DAY = 24 * 60 * 60 * 1000
const SECONDS_PER_REPETITION = 3

// Intensité (MET) multipliée par 10, comme dans l'API
export const REST_MET = 20
const RUN_MET = 98
const STRENGTH_MET = 50

export const zones: Record<Zone, string> = {
    jambes: 'Jambes et fessiers',
    bras: 'Bras et poitrine',
    ventre: 'Ventre et dos',
    corps: 'Tout le corps',
    souffle: 'Jambes et souffle',
}

export const activiteNames: Record<ActiviteKind, string> = {
    course: 'Course à pied',
    velo: 'Vélo',
    renfo: 'Renforcement',
}

const dayFormatter = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    timeZone: 'UTC',
})

const distanceFormatter = new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 1,
})

// effort : somme des secondes multipliées par leur intensité
export const getCalories = (effort: number, weight: number | null) =>
    weight === null
        ? null
        : Math.round(((effort / 10) * (weight / 1000)) / 3600)

const getBikeMet = (duration: number, distance: number | null) => {
    if (!distance) return 68

    const speed = distance / 1000 / (duration / 3600)

    if (speed < 16) return 40
    if (speed < 19) return 68
    if (speed < 22.5) return 80

    return 100
}

export function estimateCalories(
    kind: ActiviteKind,
    duration: number,
    distance: number | null,
    weight: number | null
): number | null {
    if (weight === null) return null

    // Courir dépense environ 1 kcal par kilo et par kilomètre
    if (kind === 'course' && distance) {
        return Math.round((distance / 1000) * (weight / 1000))
    }

    const met = {
        course: RUN_MET,
        velo: getBikeMet(duration, distance),
        renfo: STRENGTH_MET,
    }[kind]

    return getCalories(met * duration, weight)
}

const getSeconds = ({ unit, quantity }: ProgrammeExercice) =>
    unit === 'secondes' ? quantity : quantity * SECONDS_PER_REPETITION

export function getProgrammeSummary(
    { rounds, exercices }: Programme,
    { weight, rest }: ParametresFitness
) {
    const work = exercices.map((item) => ({
        seconds: getSeconds(item),
        met: item.met,
    }))
    const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)
    const restSeconds = Math.max(0, exercices.length * rounds - 1) * rest
    const effort =
        rounds * sum(work.map(({ seconds, met }) => seconds * met)) +
        restSeconds * REST_MET

    return {
        duration:
            rounds * sum(work.map(({ seconds }) => seconds)) + restSeconds,
        calories: getCalories(effort, weight),
    }
}

export const describeProgramme = (
    programme: Programme,
    settings: ParametresFitness
) => {
    const { duration, calories } = getProgrammeSummary(programme, settings)

    return [
        plural(programme.exercices.length, 'exercice'),
        plural(programme.rounds, 'tour'),
        formatDuration(duration),
        calories === null ? null : `environ ${calories}\u00a0kcal`,
    ]
        .filter(Boolean)
        .join(' · ')
}

export const plural = (count: number, word: string) =>
    `${count} ${word}${count > 1 ? 's' : ''}`

export const describeQuantity = ({ unit, quantity }: ProgrammeExercice) =>
    plural(quantity, unit === 'secondes' ? 'seconde' : 'répétition')

export function addDays(date: string, days: number): string {
    return new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10)
}

// Du lundi au dimanche
export function getWeek(date: string) {
    const weekday = (new Date(date).getUTCDay() + 6) % 7
    const start = addDays(date, -weekday)

    return { start, end: addDays(start, 6) }
}

export function formatWeek(start: string, today: string): string {
    const current = getWeek(today).start

    if (start === current) return 'Cette semaine'
    if (start === addDays(current, -7)) return 'La semaine dernière'
    if (start === addDays(current, 7)) return 'La semaine prochaine'

    return formatPeriod(start, addDays(start, 6))
}

export function getWeekSummary(activites: Activite[], start: string) {
    const week = activites.filter(
        ({ date }) => date >= start && date <= addDays(start, 6)
    )
    const sum = (list: Activite[], key: 'duration' | 'distance' | 'calories') =>
        list.reduce((total, activite) => total + (activite[key] ?? 0), 0)

    return {
        count: week.length,
        duration: sum(week, 'duration'),
        distance: sum(week, 'distance'),
        calories: sum(week, 'calories'),
        days: Array.from({ length: 7 }, (_, index) =>
            sum(
                week.filter(({ date }) => date === addDays(start, index)),
                'duration'
            )
        ),
    }
}

export function groupByWeek(activites: Activite[]) {
    const groups: { start: string; activites: Activite[] }[] = []

    for (const activite of activites) {
        const { start } = getWeek(activite.date)
        const group = groups.at(-1)

        if (group?.start === start) group.activites.push(activite)
        else groups.push({ start, activites: [activite] })
    }

    return groups
}

export function formatDuration(seconds: number): string {
    if (seconds > 0 && seconds < 60) return `${Math.round(seconds)}\u00a0s`

    const minutes = Math.round(seconds / 60)

    if (minutes < 60) return `${minutes}\u00a0min`

    const rest = minutes % 60
    const hours = `${Math.floor(minutes / 60)}\u00a0h`

    return rest ? `${hours}\u00a0${String(rest).padStart(2, '0')}` : hours
}

export function formatClock(seconds: number): string {
    const pad = (value: number) => String(value).padStart(2, '0')
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const rest = pad(Math.floor(seconds % 60))

    return hours ? `${hours}:${pad(minutes)}:${rest}` : `${minutes}:${rest}`
}

export const formatKilometers = (meters: number) =>
    distanceFormatter.format(meters / 1000)

export const describeActivite = ({ date, duration, distance }: Activite) => {
    const day = dayFormatter.format(new Date(date))

    return [
        day.charAt(0).toUpperCase() + day.slice(1),
        formatDuration(duration),
        distance ? `${formatKilometers(distance)}\u00a0km` : null,
    ]
        .filter(Boolean)
        .join(' · ')
}

// Vide : pas de distance. Mal écrite : 0, que l'API refuse
export const parseDistance = (value: string): number | null =>
    value.trim() ? (parseWeight(value.replace('km', '')) ?? 0) : null
