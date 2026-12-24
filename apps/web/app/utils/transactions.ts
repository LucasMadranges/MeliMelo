import { monthNames } from './month'

export interface TransactionGroup<T> {
    label: string
    items: T[]
    showDate: boolean
}

const getDayBefore = (day: string): string => {
    const date = new Date(day)
    date.setUTCDate(date.getUTCDate() - 1)

    return date.toISOString().slice(0, 10)
}

export function groupByMoment<T extends { date: string }>(
    items: T[],
    month: string,
    today: string
): TransactionGroup<T>[] {
    const yesterday = getDayBefore(today)
    const monthName = monthNames[Number(month.slice(5)) - 1]
    const hasRecent = items.some(({ date }) => date >= yesterday)

    return [
        {
            label: 'À venir',
            items: items.filter(({ date }) => date > today),
            showDate: true,
        },
        {
            label: "Aujourd'hui",
            items: items.filter(({ date }) => date === today),
            showDate: false,
        },
        {
            label: 'Hier',
            items: items.filter(({ date }) => date === yesterday),
            showDate: false,
        },
        {
            label: `${hasRecent ? 'Plus tôt en' : 'En'} ${monthName}`,
            items: items.filter(({ date }) => date < yesterday),
            showDate: true,
        },
    ].filter((group) => group.items.length)
}
