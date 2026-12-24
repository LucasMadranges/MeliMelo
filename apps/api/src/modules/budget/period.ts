export interface Period {
    month: string
    start: string
    end: string
}

interface Schedule {
    day: number
    month?: number | null
}

const DAY = 24 * 60 * 60 * 1000

export function addDays(date: string, days: number): string {
    return new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10)
}

export function shiftMonth(month: string, offset: number): string {
    const [year, monthNumber] = month.split('-').map(Number)

    return new Date(Date.UTC(year, monthNumber - 1 + offset, 1))
        .toISOString()
        .slice(0, 7)
}

export function getToday(): string {
    return new Intl.DateTimeFormat('sv-SE', {
        timeZone: 'Europe/Paris',
    }).format(new Date())
}

// Le 31 février devient le dernier jour de février
export function toDate(month: string, day: number): string {
    const lastDay = Number(addDays(`${shiftMonth(month, 1)}-01`, -1).slice(8))

    return `${month}-${String(Math.min(day, lastDay)).padStart(2, '0')}`
}

// Une paie de fin de mois finance le mois suivant
function getFirstMonth(period: string, startDay: number): string {
    return shiftMonth(period, startDay > 15 ? -1 : 0)
}

function getDueMonth(period: string, day: number, startDay: number): string {
    return shiftMonth(getFirstMonth(period, startDay), day >= startDay ? 0 : 1)
}

export function getPeriod(month: string, startDay: number): Period {
    const firstMonth = getFirstMonth(month, startDay)

    return {
        month,
        start: toDate(firstMonth, startDay),
        end: addDays(toDate(shiftMonth(firstMonth, 1), startDay), -1),
    }
}

export function getPeriodOf(date: string, startDay: number): Period {
    const period = getPeriod(date.slice(0, 7), startDay)

    if (date < period.start) {
        return getPeriod(shiftMonth(period.month, -1), startDay)
    }

    if (date > period.end) {
        return getPeriod(shiftMonth(period.month, 1), startDay)
    }

    return period
}

export function getOccurrence(
    { day, month }: Schedule,
    period: string,
    startDay: number
): string | null {
    const dueMonth = getDueMonth(period, day, startDay)

    if (month && Number(dueMonth.slice(5)) !== month) return null

    const date = toDate(dueMonth, day)
    const { end } = getPeriod(period, startDay)

    // Dans un mois court, la date peut dépasser la fin de la période
    return date > end ? end : date
}

export function convertPeriod(
    period: string,
    day: number,
    oldStartDay: number,
    newStartDay: number
): string {
    const dueMonth = getDueMonth(period, day, oldStartDay)

    return [-1, 0, 1]
        .map((offset) => shiftMonth(dueMonth, offset))
        .find((month) => getDueMonth(month, day, newStartDay) === dueMonth)!
}
