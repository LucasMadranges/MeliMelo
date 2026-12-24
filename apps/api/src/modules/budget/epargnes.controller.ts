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
import { EpargneDto } from './budget.dto'
import { EpargnesService } from './epargnes.service'

@Controller('budget/epargnes')
export class EpargnesController {
    constructor(private readonly epargnesService: EpargnesService) {}

    @Get()
    list(@UserId() userId: string) {
        return this.epargnesService.list(userId)
    }

    @Post()
    create(@UserId() userId: string, @Body() item: EpargneDto) {
        return this.epargnesService.create(userId, item)
    }

    @Put(':id')
    update(
        @UserId() userId: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() item: EpargneDto
    ) {
        return this.epargnesService.update(userId, id, item)
    }

    @Delete(':id')
    remove(@UserId() userId: string, @Param('id', ParseIntPipe) id: number) {
        return this.epargnesService.remove(userId, id)
    }
}
