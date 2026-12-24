import { Injectable, Logger } from '@nestjs/common'
import { fetchWeatherApi } from 'openmeteo'
import type { Weather, WeatherDay } from './weather.type'

const URL = 'https://api.open-meteo.com/v1/forecast'
const MINUTE = 60 * 1000
const DAY = 24 * 60 * MINUTE
const TIMEOUT = 2000

type Response = Awaited<ReturnType<typeof fetchWeatherApi>>[number]

// + 0 transforme -0 en 0
const round = (temperature: number) => Math.round(temperature) + 0

function getDays(response: Response): WeatherDay[] {
    const daily = response.daily()!
    const [codes, max, min] = [0, 1, 2].map((index) =>
        daily.variables(index)!.valuesArray()!
    )
    // Midi du premier jour, pour ne pas changer de date avec l'heure d'été
    const noon =
        (Number(daily.time()) + response.utcOffsetSeconds()) * 1000 + DAY / 2

    return Array.from(codes, (code, index) => ({
        date: new Date(noon + index * DAY).toISOString().slice(0, 10),
        code,
        max: round(max[index]),
        min: round(min[index]),
    }))
}

@Injectable()
export class WeatherService {
    private cached: Promise<Weather | null> | null = null
    private expiresAt = 0

    constructor(private readonly logger: Logger) {}

    // Open-Meteo actualise ses mesures tous les quarts d'heure
    getWeather(): Promise<Weather | null> {
        if (!this.cached || Date.now() >= this.expiresAt) {
            this.expiresAt = Date.now() + 15 * MINUTE
            this.cached = this.fetchWeather()
        }

        return this.cached
    }

    // Sans lieu ou en cas de panne, l'accueil s'affiche simplement sans météo
    private async fetchWeather(): Promise<Weather | null> {
        const latitude = process.env.WEATHER_LATITUDE
        const longitude = process.env.WEATHER_LONGITUDE

        if (!latitude || !longitude) return null

        try {
            const [response] = await fetchWeatherApi(
                URL,
                {
                    latitude,
                    longitude,
                    current: ['temperature_2m', 'weather_code', 'is_day'],
                    daily: [
                        'weather_code',
                        'temperature_2m_max',
                        'temperature_2m_min',
                    ],
                    past_days: 1,
                    forecast_days: 6,
                    timezone: 'Europe/Paris',
                },
                1,
                undefined,
                undefined,
                { signal: AbortSignal.timeout(TIMEOUT) }
            )
            const current = response.current()!
            const [temperature, code, isDay] = [0, 1, 2].map((index) =>
                current.variables(index)!.value()
            )

            return {
                temperature: round(temperature),
                code,
                isDay: isDay === 1,
                updatedAt: Date.now(),
                days: getDays(response),
            }
        } catch (error) {
            this.logger.error(
                `Météo indisponible : ${error instanceof Error ? error.message : error}`
            )
            this.expiresAt = Date.now() + MINUTE

            return null
        }
    }
}
