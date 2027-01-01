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
import { CodesService } from './codes.service'
import { CodeDto, PlatCuisineDto, StockDto, UtiliseDto } from './frigo.dto'
import { StocksService } from './stocks.service'

@Controller('frigo')
export class FrigoController {
    constructor(
        private readonly codesService: CodesService,
        private readonly stocksService: StocksService
    ) {}

    @Get()
    list() {
        return this.stocksService.list()
    }

    @Get('codes/:code')
    findCode(@Param() { code }: CodeDto) {
        return this.codesService.find(code)
    }

    @Get('utilise')
    listUsage(@Query() plat: PlatCuisineDto) {
        return this.stocksService.listUsage(plat)
    }

    @Post('utilise')
    take(@Body() usage: UtiliseDto) {
        return this.stocksService.take(usage)
    }

    @Post()
    create(@Body() stock: StockDto) {
        return this.stocksService.create(stock)
    }

    @Put(':id')
    update(@Param('id', ParseIntPipe) id: number, @Body() stock: StockDto) {
        return this.stocksService.update(id, stock)
    }

    @Delete(':id')
    remove(@Param('id', ParseIntPipe) id: number) {
        return this.stocksService.remove(id)
    }
}
