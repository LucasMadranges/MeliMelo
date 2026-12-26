import { Body, Controller, Get, Put } from '@nestjs/common'
import { UserId } from '../auth/user-id.decorator'
import { ParametresFitnessDto } from './fitness.dto'
import { ParametresService } from './parametres.service'

@Controller('fitness/parametres')
export class ParametresController {
    constructor(private readonly parametresService: ParametresService) {}

    @Get()
    get(@UserId() userId: string) {
        return this.parametresService.get(userId)
    }

    @Put()
    update(@UserId() userId: string, @Body() settings: ParametresFitnessDto) {
        return this.parametresService.update(userId, settings)
    }
}
