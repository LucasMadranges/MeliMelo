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
import { ChargeFixeDto } from './budget.dto'
import { ChargesFixesService } from './charges-fixes.service'

@Controller('budget/charges-fixes')
export class ChargesFixesController {
    constructor(private readonly chargesFixesService: ChargesFixesService) {}

    @Get()
    list(@UserId() userId: string) {
        return this.chargesFixesService.list(userId)
    }

    @Post()
    create(@UserId() userId: string, @Body() item: ChargeFixeDto) {
        return this.chargesFixesService.create(userId, item)
    }

    @Put(':id')
    update(
        @UserId() userId: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() item: ChargeFixeDto
    ) {
        return this.chargesFixesService.update(userId, id, item)
    }

    @Delete(':id')
    remove(@UserId() userId: string, @Param('id', ParseIntPipe) id: number) {
        return this.chargesFixesService.remove(userId, id)
    }
}
