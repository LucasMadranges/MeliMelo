import { Controller, Get, Query } from '@nestjs/common'
import { UserId } from '../auth/user-id.decorator'
import { SuiviQuery } from './budget.dto'
import { SuiviService } from './suivi.service'

@Controller('budget/suivi')
export class SuiviController {
    constructor(private readonly suiviService: SuiviService) {}

    @Get()
    get(@UserId() userId: string, @Query() { mois, date }: SuiviQuery) {
        return this.suiviService.get(userId, mois, date)
    }
}
