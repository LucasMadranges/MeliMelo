import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseIntPipe,
    Put,
    Query,
} from '@nestjs/common'
import { RepasDto, SemaineDto } from './recettes.dto'
import { RepasService } from './repas.service'

@Controller('recettes/repas')
export class RepasController {
    constructor(private readonly repasService: RepasService) {}

    @Get()
    list(@Query() { debut }: SemaineDto) {
        return this.repasService.list(debut)
    }

    @Put()
    save(@Body() item: RepasDto) {
        return this.repasService.save(item)
    }

    @Delete(':id')
    remove(@Param('id', ParseIntPipe) id: number) {
        return this.repasService.remove(id)
    }
}
