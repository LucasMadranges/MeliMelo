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
import { PochetteDto } from './budget.dto'
import { PochettesService } from './pochettes.service'

@Controller('budget/pochettes')
export class PochettesController {
    constructor(private readonly pochettesService: PochettesService) {}

    @Get()
    list(@UserId() userId: string) {
        return this.pochettesService.list(userId)
    }

    @Post()
    create(@UserId() userId: string, @Body() item: PochetteDto) {
        return this.pochettesService.create(userId, item)
    }

    @Put(':id')
    update(
        @UserId() userId: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() item: PochetteDto
    ) {
        return this.pochettesService.update(userId, id, item)
    }

    @Delete(':id')
    remove(@UserId() userId: string, @Param('id', ParseIntPipe) id: number) {
        return this.pochettesService.remove(userId, id)
    }
}
