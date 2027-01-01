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
import { UserId } from '../auth/user-id.decorator'
import { AchatDto, IdeeDto, PersonneDto } from './anniversaires.dto'
import { IdeesService } from './idees.service'
import { PersonnesService } from './personnes.service'

@Controller('anniversaires')
export class AnniversairesController {
    constructor(
        private readonly ideesService: IdeesService,
        private readonly personnesService: PersonnesService
    ) {}

    @Get()
    list() {
        return this.personnesService.list()
    }

    @Get('comptes')
    listComptes() {
        return this.personnesService.listComptes()
    }

    @Post()
    create(@Body() personne: PersonneDto) {
        return this.personnesService.create(personne)
    }

    @Put(':id')
    update(
        @UserId() userId: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() personne: PersonneDto
    ) {
        return this.personnesService.update(userId, id, personne)
    }

    @Delete(':id')
    remove(@UserId() userId: string, @Param('id', ParseIntPipe) id: number) {
        return this.personnesService.remove(userId, id)
    }

    @Get(':id/idees')
    listIdees(@UserId() userId: string, @Param('id', ParseIntPipe) id: number) {
        return this.ideesService.list(userId, id)
    }

    @Post(':id/idees')
    createIdee(
        @UserId() userId: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() idee: IdeeDto
    ) {
        return this.ideesService.create(userId, id, idee)
    }

    @Put('idees/:id')
    updateIdee(
        @UserId() userId: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() idee: IdeeDto
    ) {
        return this.ideesService.update(userId, id, idee)
    }

    @Put('idees/:id/achat')
    buyIdee(
        @UserId() userId: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() { bought }: AchatDto
    ) {
        return this.ideesService.buy(userId, id, bought)
    }

    @Delete('idees/:id')
    removeIdee(
        @UserId() userId: string,
        @Param('id', ParseIntPipe) id: number
    ) {
        return this.ideesService.remove(userId, id)
    }
}
