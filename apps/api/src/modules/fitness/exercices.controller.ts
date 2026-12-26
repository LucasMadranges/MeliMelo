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
import { ExerciceDto } from './fitness.dto'
import { ExercicesService } from './exercices.service'

@Controller('fitness/exercices')
export class ExercicesController {
    constructor(private readonly exercicesService: ExercicesService) {}

    @Get()
    list(@UserId() userId: string) {
        return this.exercicesService.list(userId)
    }

    @Post()
    create(@UserId() userId: string, @Body() exercice: ExerciceDto) {
        return this.exercicesService.create(userId, exercice)
    }

    @Put(':id')
    update(
        @UserId() userId: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() exercice: ExerciceDto
    ) {
        return this.exercicesService.update(userId, id, exercice)
    }

    @Delete(':id')
    remove(@UserId() userId: string, @Param('id', ParseIntPipe) id: number) {
        return this.exercicesService.remove(userId, id)
    }
}
