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
import { SoinDto, SoinFaitDto } from './animaux.dto'
import { SoinsService } from './soins.service'

@Controller('animaux/chats/:chatId/soins')
export class SoinsController {
    constructor(private readonly soinsService: SoinsService) {}

    @Get()
    list(@Param('chatId', ParseIntPipe) chatId: number) {
        return this.soinsService.list(chatId)
    }

    @Post()
    create(
        @Param('chatId', ParseIntPipe) chatId: number,
        @Body() item: SoinDto
    ) {
        return this.soinsService.create(chatId, item)
    }

    @Post(':id/fait')
    markDone(
        @Param('chatId', ParseIntPipe) chatId: number,
        @Param('id', ParseIntPipe) id: number,
        @Body() { date }: SoinFaitDto
    ) {
        return this.soinsService.markDone(chatId, id, date)
    }

    @Put(':id')
    update(
        @Param('chatId', ParseIntPipe) chatId: number,
        @Param('id', ParseIntPipe) id: number,
        @Body() item: SoinDto
    ) {
        return this.soinsService.update(chatId, id, item)
    }

    @Delete(':id')
    remove(
        @Param('chatId', ParseIntPipe) chatId: number,
        @Param('id', ParseIntPipe) id: number
    ) {
        return this.soinsService.remove(chatId, id)
    }
}
