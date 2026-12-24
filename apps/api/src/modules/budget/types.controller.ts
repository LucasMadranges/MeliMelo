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
import { TypeDto } from './budget.dto'
import { TypesService } from './types.service'

@Controller('budget/types')
export class TypesController {
    constructor(private readonly typesService: TypesService) {}

    @Get()
    list(@UserId() userId: string) {
        return this.typesService.list(userId)
    }

    @Post()
    create(@UserId() userId: string, @Body() type: TypeDto) {
        return this.typesService.create(userId, type)
    }

    @Put(':id')
    update(
        @UserId() userId: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() type: TypeDto
    ) {
        return this.typesService.update(userId, id, type)
    }

    @Delete(':id')
    remove(@UserId() userId: string, @Param('id', ParseIntPipe) id: number) {
        return this.typesService.remove(userId, id)
    }
}
