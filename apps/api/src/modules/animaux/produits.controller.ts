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
import { ProduitDto } from './animaux.dto'
import { ProduitsService } from './produits.service'

@Controller('animaux/chats/:chatId/produits')
export class ProduitsController {
    constructor(private readonly produitsService: ProduitsService) {}

    @Get()
    list(@Param('chatId', ParseIntPipe) chatId: number) {
        return this.produitsService.list(chatId)
    }

    @Post()
    create(
        @Param('chatId', ParseIntPipe) chatId: number,
        @Body() item: ProduitDto
    ) {
        return this.produitsService.create(chatId, item)
    }

    @Put(':id')
    update(
        @Param('chatId', ParseIntPipe) chatId: number,
        @Param('id', ParseIntPipe) id: number,
        @Body() item: ProduitDto
    ) {
        return this.produitsService.update(chatId, id, item)
    }

    @Delete(':id')
    remove(
        @Param('chatId', ParseIntPipe) chatId: number,
        @Param('id', ParseIntPipe) id: number
    ) {
        return this.produitsService.remove(chatId, id)
    }
}
