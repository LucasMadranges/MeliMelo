import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseIntPipe,
    Post,
    Put,
} from '@nestjs/common'
import { UserId } from '../auth/user-id.decorator'
import { RevenuDto } from './budget.dto'
import { RevenusService } from './revenus.service'

@Controller('budget/revenus')
export class RevenusController {
    constructor(private readonly revenusService: RevenusService) {}

    @Get()
    list(@UserId() userId: string) {
        return this.revenusService.list(userId)
    }

    @Post()
    create(@UserId() userId: string, @Body() item: RevenuDto) {
        return this.revenusService.create(userId, item)
    }

    @Put(':id')
    update(
        @UserId() userId: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() item: RevenuDto
    ) {
        return this.revenusService.update(userId, id, item)
    }

    @Delete(':id')
    remove(@UserId() userId: string, @Param('id', ParseIntPipe) id: number) {
        return this.revenusService.remove(userId, id)
    }
}
