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
import { UserId } from '../auth/user-id.decorator'
import { DirectService } from './direct.service'
import { IconeDto, NewPageDto, PlaceDto } from './notes.dto'
import { NotesService } from './notes.service'

@Controller('notes')
export class NotesController {
    constructor(
        private readonly notesService: NotesService,
        private readonly directService: DirectService
    ) {}

    @Get()
    list(@UserId() userId: string) {
        return this.notesService.list(userId)
    }

    @Get('recentes')
    listRecent(@UserId() userId: string) {
        return this.notesService.listRecent(userId)
    }

    @Get('recherche')
    search(@UserId() userId: string, @Query('q') query: unknown) {
        return this.notesService.search(
            userId,
            typeof query === 'string' ? query : ''
        )
    }

    @Post()
    create(@UserId() userId: string, @Body() page: NewPageDto) {
        return this.notesService.create(userId, page)
    }

    // Sans attendre la pause, avant de quitter la page
    @Post(':id/enregistrement')
    save(@UserId() userId: string, @Param('id', ParseIntPipe) id: number) {
        return this.directService.save(userId, id)
    }

    @Put(':id/icone')
    setIcon(
        @UserId() userId: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() { icon }: IconeDto
    ) {
        return this.notesService.setIcon(userId, id, icon)
    }

    @Put(':id/place')
    async move(
        @UserId() userId: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() place: PlaceDto
    ) {
        const moved = await this.notesService.move(userId, id, place)
        await this.directService.checkAccess()

        return moved
    }

    @Delete(':id')
    async remove(
        @UserId() userId: string,
        @Param('id', ParseIntPipe) id: number
    ) {
        await this.notesService.remove(userId, id)
        await this.directService.checkAccess()
    }
}
