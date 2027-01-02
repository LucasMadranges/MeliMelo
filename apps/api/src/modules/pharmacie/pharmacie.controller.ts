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
import { CodeDto } from '../frigo/frigo.dto'
import { MedicamentsService } from './medicaments.service'
import { BoiteDto, FicheDto, MedicamentDto } from './pharmacie.dto'

@Controller('pharmacie')
export class PharmacieController {
    constructor(private readonly medicamentsService: MedicamentsService) {}

    @Get()
    list() {
        return this.medicamentsService.list()
    }

    @Get('codes/:code')
    findCode(@Param() { code }: CodeDto) {
        return this.medicamentsService.findCode(code)
    }

    @Post()
    create(@Body() medicament: MedicamentDto) {
        return this.medicamentsService.create(medicament)
    }

    @Put('boites/:id')
    updateBoite(
        @Param('id', ParseIntPipe) id: number,
        @Body() boite: BoiteDto
    ) {
        return this.medicamentsService.updateBoite(id, boite)
    }

    @Delete('boites/:id')
    removeBoite(@Param('id', ParseIntPipe) id: number) {
        return this.medicamentsService.removeBoite(id)
    }

    @Put(':id')
    update(@Param('id', ParseIntPipe) id: number, @Body() fiche: FicheDto) {
        return this.medicamentsService.update(id, fiche)
    }

    @Delete(':id')
    remove(@Param('id', ParseIntPipe) id: number) {
        return this.medicamentsService.remove(id)
    }

    @Post(':id/boites')
    addBoite(@Param('id', ParseIntPipe) id: number, @Body() boite: BoiteDto) {
        return this.medicamentsService.addBoite(id, boite)
    }

    @Post(':id/fin')
    finish(@Param('id', ParseIntPipe) id: number) {
        return this.medicamentsService.finish(id)
    }

    @Post(':id/courses')
    addToCourses(@Param('id', ParseIntPipe) id: number) {
        return this.medicamentsService.addToCourses(id)
    }
}
