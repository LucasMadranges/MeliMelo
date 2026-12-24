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
import { PeseeDto } from './animaux.dto'
import { PeseesService } from './pesees.service'

@Controller('animaux/chats/:chatId/pesees')
export class PeseesController {
    constructor(private readonly peseesService: PeseesService) {}

    @Get()
    list(@Param('chatId', ParseIntPipe) chatId: number) {
        return this.peseesService.list(chatId)
    }

    @Post()
    create(
        @Param('chatId', ParseIntPipe) chatId: number,
        @Body() item: PeseeDto
    ) {
        return this.peseesService.create(chatId, item)
    }

    @Put(':id')
    update(
        @Param('chatId', ParseIntPipe) chatId: number,
        @Param('id', ParseIntPipe) id: number,
        @Body() item: PeseeDto
    ) {
        return this.peseesService.update(chatId, id, item)
    }

    @Delete(':id')
    remove(
        @Param('chatId', ParseIntPipe) chatId: number,
        @Param('id', ParseIntPipe) id: number
    ) {
        return this.peseesService.remove(chatId, id)
    }
}
