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
import { ProgrammeDto } from './fitness.dto'
import { ProgrammesService } from './programmes.service'

@Controller('fitness/programmes')
export class ProgrammesController {
    constructor(private readonly programmesService: ProgrammesService) {}

    @Get()
    list(@UserId() userId: string) {
        return this.programmesService.list(userId)
    }

    @Post()
    create(@UserId() userId: string, @Body() programme: ProgrammeDto) {
        return this.programmesService.create(userId, programme)
    }

    @Put(':id')
    update(
        @UserId() userId: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() programme: ProgrammeDto
    ) {
        return this.programmesService.update(userId, id, programme)
    }

    @Delete(':id')
    remove(@UserId() userId: string, @Param('id', ParseIntPipe) id: number) {
        return this.programmesService.remove(userId, id)
    }
}
