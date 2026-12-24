import { Body, Controller, Get, Put } from '@nestjs/common'
import { UserId } from '../auth/user-id.decorator'
import { ParametresDto } from './budget.dto'
import { PeriodsService } from './periods.service'

@Controller('budget/parametres')
export class ParametresController {
    constructor(private readonly periodsService: PeriodsService) {}

    @Get()
    async get(@UserId() userId: string): Promise<ParametresDto> {
        return { monthStartDay: await this.periodsService.getStartDay(userId) }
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
