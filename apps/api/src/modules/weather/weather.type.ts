export interface WeatherDay {
    date: string
    code: number
    max: number
    min: number
}

export interface Weather {
    temperature: number
    // Code météo de l'OMM, traduit dans l'app
    code: number
    isDay: boolean
    updatedAt: number
    // Hier, aujourd'hui et les 5 jours suivants
    days: WeatherDay[]
}
