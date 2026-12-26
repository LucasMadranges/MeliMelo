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
import { PlatsService } from './plats.service'
import { FavoriDto, PlatDto } from './recettes.dto'

@Controller('recettes')
export class PlatsController {
    constructor(private readonly platsService: PlatsService) {}

    @Get('plats')
    list() {
        return this.platsService.list()
    }

    @Get('ingredients')
    listIngredients() {
        return this.platsService.listIngredients()
    }

    @Post('plats')
    create(@Body() plat: PlatDto) {
        return this.platsService.create(plat)
    }

    @Put('plats/:id')
    update(@Param('id', ParseIntPipe) id: number, @Body() plat: PlatDto) {
        return this.platsService.update(id, plat)
    }

    @Put('plats/:id/favori')
    setFavorite(
        @Param('id', ParseIntPipe) id: number,
        @Body() { favorite }: FavoriDto
    ) {
        return this.platsService.setFavorite(id, favorite)
    }

    @Delete('plats/:id')
    remove(@Param('id', ParseIntPipe) id: number) {
        return this.platsService.remove(id)
    }
}
