const monthFormatter = new Intl.DateTimeFormat('fr-FR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
})

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
})

export function shiftMonth(month: string, offset: number): string {
    const date = new Date(`${month}-01`)
    date.setUTCMonth(date.getUTCMonth() + offset)

    return date.toISOString().slice(0, 7)
}

export function formatMonth(month: string): string {
    const label = monthFormatter.format(new Date(`${month}-01`))

    return label.charAt(0).toUpperCase() + label.slice(1)
}

export const formatDate = (date: string) => dateFormatter.format(new Date(date))

export const getToday = () =>
    new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(
        new Date()
    )

export const monthNames = Array.from({ length: 12 }, (_, index) =>
    new Date(Date.UTC(2027, index, 1)).toLocaleDateString('fr-FR', {
        month: 'long',
        timeZone: 'UTC',
    })
)
