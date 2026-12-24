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
import { ChatDto } from './animaux.dto'
import { ChatsService } from './chats.service'

@Controller('animaux/chats')
export class ChatsController {
    constructor(private readonly chatsService: ChatsService) {}

    @Get()
    list() {
        return this.chatsService.list()
    }

    @Post()
    create(@Body() item: ChatDto) {
        return this.chatsService.create(item)
    }

    @Put(':id')
    update(@Param('id', ParseIntPipe) id: number, @Body() item: ChatDto) {
        return this.chatsService.update(id, item)
    }

    @Delete(':id')
    remove(@Param('id', ParseIntPipe) id: number) {
        return this.chatsService.remove(id)
    }
}
