import { Logger } from '@nestjs/common'
import { fetchWeatherApi } from 'openmeteo'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WeatherService } from './weather.service'

vi.mock('openmeteo')

const MINUTE = 60 * 1000
const fetchWeather = vi.mocked(fetchWeatherApi)

const midnight = Date.UTC(2027, 0, 11, 23) / 1000

// Réponse d'Open-Meteo, dans l'ordre des mesures demandées
const answer = (current: number[], daily: number[][]) =>
    [
        {
            utcOffsetSeconds: () => 3600,
            current: () => ({
                variables: (index: number) => ({ value: () => current[index] }),
            }),
            daily: () => ({
                time: () => BigInt(midnight),
                variables: (index: number) => ({
                    valuesArray: () => new Float32Array(daily[index]),
                }),
            }),
        },
    ] as unknown as Awaited<ReturnType<typeof fetchWeatherApi>>

const days = [
    [3, 61],
    [7.4, 8.6],
    [-0.3, -2.7],
]

describe('WeatherService', () => {
    let service: WeatherService

    beforeEach(() => {
        vi.useFakeTimers()
        vi.stubEnv('WEATHER_LATITUDE', '48.85')
        vi.stubEnv('WEATHER_LONGITUDE', '2.35')
        fetchWeather.mockReset().mockResolvedValue(answer([8.4, 2, 1], days))
        service = new WeatherService(new Logger())
        vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {})
    })

    afterEach(() => {
        vi.useRealTimers()
        vi.unstubAllEnvs()
        vi.restoreAllMocks()
    })

    it('donne la météo du lieu configuré', async () => {
        expect(await service.getWeather()).toEqual({
            temperature: 8,
            code: 2,
            isDay: true,
            updatedAt: Date.now(),
            days: [
                { date: '2027-01-12', code: 3, max: 7, min: 0 },
                { date: '2027-01-13', code: 61, max: 9, min: -3 },
            ],
        })
        expect(fetchWeather.mock.lastCall![1]).toMatchObject({
            latitude: '48.85',
            longitude: '2.35',
            past_days: 1,
            forecast_days: 6,
        })
    })

    it("n'affiche jamais -0 °C", async () => {
        fetchWeather.mockResolvedValue(answer([-0.3, 71, 0], days))

        expect((await service.getWeather())?.temperature).toBe(0)
    })

    it('garde la réponse 15 minutes', async () => {
        await Promise.all([service.getWeather(), service.getWeather()])
        vi.advanceTimersByTime(14 * MINUTE)
        await service.getWeather()
        expect(fetchWeather).toHaveBeenCalledTimes(1)

        vi.advanceTimersByTime(2 * MINUTE)
        await service.getWeather()
        expect(fetchWeather).toHaveBeenCalledTimes(2)
    })

    it('se passe de météo en cas de panne, puis réessaie', async () => {
        fetchWeather.mockRejectedValueOnce(new Error('coupé'))

        expect(await service.getWeather()).toBeNull()
        expect(await service.getWeather()).toBeNull()
        expect(fetchWeather).toHaveBeenCalledTimes(1)

        vi.advanceTimersByTime(2 * MINUTE)
        expect(await service.getWeather()).toMatchObject({ temperature: 8 })
    })

    it("n'appelle personne sans lieu configuré", async () => {
        vi.stubEnv('WEATHER_LATITUDE', '')

        expect(await service.getWeather()).toBeNull()
        expect(fetchWeather).not.toHaveBeenCalled()
    })
})
