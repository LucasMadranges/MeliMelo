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
import { IconeDto, NewPageDto, PageDto, PlaceDto } from './notes.dto'
import { NotesService } from './notes.service'

@Controller('notes')
export class NotesController {
    constructor(private readonly notesService: NotesService) {}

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

    @Get(':id')
    get(@UserId() userId: string, @Param('id', ParseIntPipe) id: number) {
        return this.notesService.get(userId, id)
    }

    @Post()
    create(@UserId() userId: string, @Body() page: NewPageDto) {
        return this.notesService.create(userId, page)
    }

    @Put(':id')
    update(
        @UserId() userId: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() page: PageDto
    ) {
        return this.notesService.update(userId, id, page)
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
    move(
        @UserId() userId: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() place: PlaceDto
    ) {
        return this.notesService.move(userId, id, place)
    }

    @Delete(':id')
    remove(@UserId() userId: string, @Param('id', ParseIntPipe) id: number) {
        return this.notesService.remove(userId, id)
    }
}
