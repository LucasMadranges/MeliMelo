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
import { ActiviteDto } from './fitness.dto'
import { ActivitesService } from './activites.service'

@Controller('fitness/activites')
export class ActivitesController {
    constructor(private readonly activitesService: ActivitesService) {}

    @Get()
    list(@UserId() userId: string) {
        return this.activitesService.list(userId)
    }

    @Post()
    create(@UserId() userId: string, @Body() activite: ActiviteDto) {
        return this.activitesService.create(userId, activite)
    }

    @Put(':id')
    update(
        @UserId() userId: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() activite: ActiviteDto
    ) {
        return this.activitesService.update(userId, id, activite)
    }

    @Delete(':id')
    remove(@UserId() userId: string, @Param('id', ParseIntPipe) id: number) {
        return this.activitesService.remove(userId, id)
    }
}
