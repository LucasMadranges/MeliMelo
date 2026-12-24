export interface WeatherDay {
    date: string
    code: number
    max: number
    min: number
}

export interface Weather {
    temperature: number
    code: number
    isDay: boolean
    updatedAt: number
    days: WeatherDay[]
}
