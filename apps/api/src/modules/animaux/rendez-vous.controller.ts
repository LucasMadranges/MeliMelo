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
import { RendezVousDto } from './animaux.dto'
import { RendezVousService } from './rendez-vous.service'

@Controller('animaux/chats/:chatId/rendez-vous')
export class RendezVousController {
    constructor(private readonly rendezVousService: RendezVousService) {}

    @Get()
    list(@Param('chatId', ParseIntPipe) chatId: number) {
        return this.rendezVousService.list(chatId)
    }

    @Post()
    create(
        @Param('chatId', ParseIntPipe) chatId: number,
        @Body() item: RendezVousDto
    ) {
        return this.rendezVousService.create(chatId, item)
    }

    @Put(':id')
    update(
        @Param('chatId', ParseIntPipe) chatId: number,
        @Param('id', ParseIntPipe) id: number,
        @Body() item: RendezVousDto
    ) {
        return this.rendezVousService.update(chatId, id, item)
    }

    @Delete(':id')
    remove(
        @Param('chatId', ParseIntPipe) chatId: number,
        @Param('id', ParseIntPipe) id: number
    ) {
        return this.rendezVousService.remove(chatId, id)
    }
}
