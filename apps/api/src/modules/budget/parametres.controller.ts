import { Body, Controller, Get, Put } from '@nestjs/common'
import { UserId } from '../auth/user-id.decorator'
import { ParametresDto } from './budget.dto'
import { getPeriodOf, getToday } from './period'
import { PeriodsService } from './periods.service'

@Controller('budget/parametres')
export class ParametresController {
    constructor(private readonly periodsService: PeriodsService) {}

    @Get()
    async get(@UserId() userId: string) {
        const monthStartDay = await this.periodsService.getStartDay(userId)
        const { month } = getPeriodOf(getToday(), monthStartDay)

        return { monthStartDay, currentMonth: month }
    }

    @Put()
    async update(
        @UserId() userId: string,
        @Body() { monthStartDay }: ParametresDto
    ): Promise<ParametresDto> {
        await this.periodsService.setStartDay(userId, monthStartDay)

        return { monthStartDay }
    }
}
