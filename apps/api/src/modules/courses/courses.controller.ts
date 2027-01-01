import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseIntPipe,
    Post,
    Put,
    Query,
} from '@nestjs/common'
import { IngredientsService } from '../ingredients/ingredients.service'
import { ArticlesService } from './articles.service'
import {
    ArticleDto,
    CocheDto,
    PlatsPrevusDto,
    RangementDto,
    RepasChoisisDto,
} from './courses.dto'
import { PlatsPrevusService } from './plats-prevus.service'

@Controller('courses')
export class CoursesController {
    constructor(
        private readonly articlesService: ArticlesService,
        private readonly ingredientsService: IngredientsService,
        private readonly platsPrevusService: PlatsPrevusService
    ) {}

    @Get()
    list() {
        return this.articlesService.list()
    }

    @Get('ingredients')
    listIngredients() {
        return this.ingredientsService.list()
    }

    @Get('repas')
    listRepas() {
        return this.platsPrevusService.listRepas()
    }

    @Get('plats')
    listPlatIngredients(@Query() { repas }: RepasChoisisDto) {
        return this.platsPrevusService.listIngredients(repas)
    }

    @Post('plats')
    addPlats(@Body() choice: PlatsPrevusDto) {
        return this.platsPrevusService.add(choice)
    }

    @Post('rangement')
    store(@Body() choice: RangementDto) {
        return this.articlesService.store(choice)
    }

    @Post()
    create(@Body() article: ArticleDto) {
        return this.articlesService.create(article)
    }

    @Put(':id')
    update(@Param('id', ParseIntPipe) id: number, @Body() article: ArticleDto) {
        return this.articlesService.update(id, article)
    }

    @Put(':id/coche')
    check(
        @Param('id', ParseIntPipe) id: number,
        @Body() { checked }: CocheDto
    ) {
        return this.articlesService.check(id, checked)
    }

    // Avant « :id », sinon « panier » serait pris pour un numéro
    @Delete('panier')
    emptyBasket() {
        return this.articlesService.emptyBasket()
    }

    @Delete(':id')
    remove(@Param('id', ParseIntPipe) id: number) {
        return this.articlesService.remove(id)
    }
}
