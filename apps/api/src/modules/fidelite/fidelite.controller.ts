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
import { CarteDto, FavoriDto } from './fidelite.dto'
import { FideliteService } from './fidelite.service'

@Controller('fidelite')
export class FideliteController {
    constructor(private readonly fideliteService: FideliteService) {}

    @Get()
    list() {
        return this.fideliteService.list()
    }

    @Post()
    create(@Body() carte: CarteDto) {
        return this.fideliteService.create(carte)
    }

    @Put(':id')
    update(@Param('id', ParseIntPipe) id: number, @Body() carte: CarteDto) {
        return this.fideliteService.update(id, carte)
    }

    @Put(':id/favori')
    setFavorite(
        @Param('id', ParseIntPipe) id: number,
        @Body() favori: FavoriDto
    ) {
        return this.fideliteService.update(id, favori)
    }

    @Delete(':id')
    remove(@Param('id', ParseIntPipe) id: number) {
        return this.fideliteService.remove(id)
    }
}
