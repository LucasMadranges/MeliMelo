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

const shortDateFormatter = new Intl.DateTimeFormat('fr-FR', {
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

export const formatShortDate = (date: string) =>
    shortDateFormatter.format(new Date(date)).replace(/^1 /, '1er ')

// Jour d'un instant précis, à l'heure de Paris comme dans les e-mails
export const formatTimestamp = (timestamp: string) =>
    formatShortDate(
        new Date(timestamp).toLocaleDateString('sv-SE', {
            timeZone: 'Europe/Paris',
        })
    )

export function formatPeriod(start: string, end: string): string {
    const first = formatShortDate(start)
    const last = formatShortDate(end)
    const isSameMonth = start.slice(0, 7) === end.slice(0, 7)

    return `Du ${isSameMonth ? first.split(' ')[0] : first} au ${last}`
}

export const formatDay = (day: number) => (day === 1 ? '1er' : String(day))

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

// Date venue de l'adresse de la page
export const isDate = (text: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(text))
