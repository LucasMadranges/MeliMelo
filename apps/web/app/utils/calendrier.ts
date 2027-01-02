import { formatTime } from './animaux'
import type {
    Autre,
    DayItem,
    Evenement,
    EvenementFields,
} from './calendrier.type'
import { addDays } from './fitness'
import { formatDate, shiftMonth } from './month'

const MAX_DOTS = 3

export const calendrierColors = [
    { value: '#1F5C57', label: 'Lagon' },
    { value: '#DA983D', label: 'Ambre' },
    { value: '#C4605A', label: 'Rouge' },
    { value: '#2F5D8C', label: 'Bleu' },
    { value: '#6B4A8C', label: 'Violet' },
    { value: '#6B5F4E', label: 'Brun' },
]

// 0 : lundi
const getWeekday = (date: string) => (new Date(date).getUTCDay() + 6) % 7

// Semaines complètes, du lundi au dimanche
export function getMonthDays(month: string): string[] {
    const first = `${month}-01`
    const last = addDays(`${shiftMonth(month, 1)}-01`, -1)
    const start = addDays(first, -getWeekday(first))
    const end = addDays(last, 6 - getWeekday(last))
    const days = [start]

    while (days.at(-1)! < end) days.push(addDays(days.at(-1)!, 1))

    return days
}

// Un événement fini à minuit n'occupe pas le jour suivant
const getLastDay = ({ start, end, endTime }: Evenement) =>
    endTime === '00:00' && end > start ? addDays(end, -1) : end

// Anniversaires, journée entière, heures, puis repas
function getRank(item: DayItem): string {
    if (item.time) return `2 ${item.time}`
    if (item.type === 'evenement') return '1'

    return item.autre.kind === 'anniversaire' ? '0' : '3'
}

export function groupByDay(
    evenements: Evenement[],
    autres: Autre[],
    days: string[]
): Map<string, DayItem[]> {
    return new Map(
        days.map((day) => {
            const items: DayItem[] = [
                ...evenements
                    .filter(
                        (evenement) =>
                            evenement.start <= day &&
                            getLastDay(evenement) >= day
                    )
                    .map((evenement) => ({
                        type: 'evenement' as const,
                        // Commencé la veille : en haut de la journée
                        time:
                            evenement.start === day
                                ? evenement.startTime
                                : null,
                        evenement,
                    })),
                ...autres
                    .filter(({ date }) => date === day)
                    .map((autre) => ({
                        type: 'autre' as const,
                        time: autre.time,
                        autre,
                    })),
            ]

            return [
                day,
                items.sort((a, b) => getRank(a).localeCompare(getRank(b))),
            ]
        })
    )
}

// Bloc de l'accueil : chaque événement une seule fois, à son premier jour
export function getSemaine(
    evenements: Evenement[],
    autres: Autre[],
    days: string[]
): { day: string; item: DayItem }[] {
    const chats = autres.filter(({ kind }) => kind === 'chat')
    const seen = new Set<Evenement>()

    return [...groupByDay(evenements, chats, days)].flatMap(([day, items]) =>
        items
            .filter((item) => {
                if (item.type === 'autre') return true
                if (seen.has(item.evenement)) return false
                seen.add(item.evenement)

                return true
            })
            .map((item) => ({ day, item }))
    )
}

// Pastilles sous un jour du mois
export function getDots(
    items: DayItem[],
    colors: Map<number, string>
): string[] {
    const list = items.map((item) =>
        item.type === 'evenement'
            ? colors.get(item.evenement.calendrierId)
            : undefined
    )

    return [
        ...new Set(list.map((color) => color ?? 'var(--color-text-soft)')),
    ].slice(0, MAX_DOTS)
}

const capitalize = (text: string) =>
    text.charAt(0).toUpperCase() + text.slice(1)

export const formatDayTitle = (day: string) =>
    capitalize(formatDate(day).replace(' 1 ', ' 1er '))

// Deux lignes : la date, puis l'heure ou la date de fin
export function describeDates(evenement: EvenementFields): [string, string] {
    const { start, end, startTime, endTime } = evenement

    if (start === end) {
        return [
            formatDayTitle(start),
            startTime && endTime
                ? `De ${formatTime(startTime)} à ${formatTime(endTime)}`
                : 'Toute la journée',
        ]
    }

    const describe = (day: string, time: string | null) =>
        formatDayTitle(day).toLowerCase() +
        (time ? ` à ${formatTime(time)}` : '')

    return [`Du ${describe(start, startTime)}`, `au ${describe(end, endTime)}`]
}

export function getTimeInfo(evenement: Evenement, day: string): string | null {
    const { start, end, startTime, endTime } = evenement

    if (!startTime || !endTime) return null
    if (day === start) return formatTime(startTime)

    return day === end ? `Jusqu'à ${formatTime(endTime)}` : null
}

const alerts = [
    { value: 0, label: "À l'heure de l'événement" },
    { value: 10, label: '10 minutes avant' },
    { value: 30, label: '30 minutes avant' },
    { value: 60, label: '1 heure avant' },
    { value: 120, label: '2 heures avant' },
    { value: 1440, label: '1 jour avant' },
    { value: 10_080, label: '1 semaine avant' },
]

const dayAlerts = [
    { value: -540, label: 'Le jour même à 9 h' },
    { value: 900, label: 'La veille à 9 h' },
    { value: 9540, label: 'Une semaine avant à 9 h' },
]

// L'alerte actuelle est gardée, même choisie sur l'iPhone
export function getAlerts(isAllDay: boolean, current: number | null) {
    const list = isAllDay ? dayAlerts : alerts

    return current === null || list.some(({ value }) => value === current)
        ? list
        : [...list, { value: current, label: `${current} minutes avant` }]
}

export const describeAlert = ({ startTime, alert }: EvenementFields) =>
    getAlerts(startTime === null, alert).find(({ value }) => value === alert)
        ?.label ?? null

export function addHour(date: string, time: string): [string, string] {
    const end = new Date(Date.parse(`${date}T${time}Z`) + 60 * 60 * 1000)
        .toISOString()
        .slice(0, 16)

    return [end.slice(0, 10), end.slice(11)]
}

// Une fin avant le début devient une heure plus tard
export function fixEnd(dates: {
    start: string
    startTime: string
    end: string
    endTime: string
}): [string, string] {
    const { start, startTime, end, endTime } = dates

    return `${end} ${endTime}` > `${start} ${startTime}`
        ? [end, endTime]
        : addHour(start, startTime)
}
