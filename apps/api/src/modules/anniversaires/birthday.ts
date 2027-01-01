interface Birth {
    day: number
    month: number
}

const getLastDay = (month: number, year: number) =>
    new Date(Date.UTC(year, month, 0)).getUTCDate()

const pad = (value: number) => String(value).padStart(2, '0')

// Né un 29 février : fêté le 28 les années qui n'ont pas de 29
export const getBirthday = ({ day, month }: Birth, year: number) =>
    `${year}-${pad(month)}-${pad(Math.min(day, getLastDay(month, year)))}`

export function getNextBirthday(birth: Birth, today: string): string {
    const year = Number(today.slice(0, 4))
    const birthday = getBirthday(birth, year)

    return birthday >= today ? birthday : getBirthday(birth, year + 1)
}

// Sans année, le 29 février est accepté
export const isRealDate = (
    { day, month, year }: Birth & { year: number | null },
    today: string
) =>
    day <= getLastDay(month, year ?? 2000) &&
    (year === null || getBirthday({ day, month }, year) <= today)
