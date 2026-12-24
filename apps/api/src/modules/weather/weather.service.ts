import { Injectable, Logger } from '@nestjs/common'
import { fetchWeatherApi } from 'openmeteo'
import type { Weather } from './weather.type'

const URL = 'https://api.open-meteo.com/v1/forecast'
const MINUTE = 60 * 1000
const TIMEOUT = 2000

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
                // + 0 transforme -0 en 0
                temperature: Math.round(temperature) + 0,
                code,
                isDay: isDay === 1,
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
