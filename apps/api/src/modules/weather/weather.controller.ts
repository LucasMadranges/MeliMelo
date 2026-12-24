import { Controller, Get } from '@nestjs/common'
import { WeatherService } from './weather.service'
import type { Weather } from './weather.type'

@Controller('weather')
export class WeatherController {
    constructor(private readonly weatherService: WeatherService) {}

    @Get()
    async getWeather(): Promise<{ weather: Weather | null }> {
        return { weather: await this.weatherService.getWeather() }
    }
}
