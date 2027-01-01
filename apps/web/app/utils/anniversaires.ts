import type { Groupe, Personne } from './anniversaires.type'
import { addDays, plural } from './fitness'
import { formatDate, formatDay, formatMonth } from './month'

const DAY = 24 * 60 * 60 * 1000
const SOON_DAYS = 7

export const groupes: Record<Groupe, string> = {
    famille: 'Famille',
    amis: 'Amis',
    travail: 'Travail',
    autres: 'Autres',
}

const weekdayFormatter = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    timeZone: 'UTC',
})

const capitalize = (text: string) =>
    text.charAt(0).toUpperCase() + text.slice(1)

const getWeekday = (date: string) => weekdayFormatter.format(new Date(date))

// Âge fêté au prochain anniversaire
const getAge = ({ year, next }: Personne) =>
    year === null ? null : Number(next.slice(0, 4)) - year

const getDaysUntil = (date: string, today: string) =>
    Math.round((Date.parse(date) - Date.parse(today)) / DAY)

// La liste arrive déjà dans l'ordre des prochains anniversaires
export function groupPersonnes(
    personnes: Personne[],
    filter: Groupe | 'tous',
    today: string
) {
    const shown = personnes.filter(
        ({ groupe }) => filter === 'tous' || groupe === filter
    )
    const months = new Map<string, Personne[]>()

    for (const personne of shown) {
        if (personne.next === today) continue

        const month = personne.next.slice(0, 7)
        months.set(month, [...(months.get(month) ?? []), personne])
    }

    return {
        today: shown.filter(({ next }) => next === today),
        months: [...months].map(([month, personnes]) => ({
            month,
            label: formatMonth(month).replace(` ${today.slice(0, 4)}`, ''),
            personnes,
        })),
    }
}

export function formatWait(next: string, today: string): string {
    const days = getDaysUntil(next, today)

    if (days === 0) return "aujourd'hui"
    if (days === 1) return 'demain'
    if (days < 60) return `dans ${days} jours`

    return `dans ${Math.max(2, Math.floor(days / 30.44))} mois`
}

export function describeDate(personne: Personne): string {
    const { next } = personne
    const age = getAge(personne)
    const day = `${capitalize(getWeekday(next))} ${formatDay(Number(next.slice(8)))}`

    return age ? `${day} · ${plural(age, 'an')}` : day
}

export function describeToday(personne: Personne): string {
    const age = getAge(personne)

    if (age === null) return "Fête son anniversaire aujourd'hui"
    if (age === 0) return "Vient de naître aujourd'hui"
    if (age === 1) return "Fête son premier anniversaire aujourd'hui"

    return `Fête ses ${age} ans aujourd'hui`
}

export function describeBirthday(personne: Personne, today: string): string {
    const { next } = personne

    if (next === today) return describeToday(personne)

    const age = getAge(personne)
    const date = `le ${formatDate(next).replace(/ 1 /, ' 1er ')}, ${formatWait(next, today)}`

    return age ? `${plural(age, 'an')} ${date}` : capitalize(date)
}

export const getSoon = (personnes: Personne[], today: string) =>
    personnes.filter(({ next }) => next <= addDays(today, SOON_DAYS))

export function describeSoon(personne: Personne, today: string): string {
    const { next } = personne
    const days = getDaysUntil(next, today)

    if (days === 0) return describeToday(personne)

    const age = getAge(personne)
    const weekday = `${getWeekday(next)}${days === SOON_DAYS ? ' prochain' : ''}`

    return `${age ? plural(age, 'an') : 'Anniversaire'} ${days === 1 ? 'demain' : weekday}`
}
