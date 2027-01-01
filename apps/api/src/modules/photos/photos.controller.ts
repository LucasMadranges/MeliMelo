import {
    BadRequestException,
    Controller,
    Get,
    Header,
    Param,
    ParseIntPipe,
    Post,
    StreamableFile,
    UploadedFile,
    UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { UserId } from '../auth/user-id.decorator'
import { PhotosService } from './photos.service'

const MAX_SIZE = 2 * 1024 * 1024

@Controller('photos')
export class PhotosController {
    constructor(private readonly photosService: PhotosService) {}

    // Une photo ne change jamais : en choisir une autre crée un nouvel identifiant
    @Get(':id')
    @Header('Cache-Control', 'private, max-age=31536000, immutable')
    @Header('X-Content-Type-Options', 'nosniff')
    async get(@UserId() userId: string, @Param('id', ParseIntPipe) id: number) {
        return new StreamableFile(await this.photosService.get(userId, id), {
            type: 'image/jpeg',
        })
    }

    @Post()
    @UseInterceptors(
        FileInterceptor('photo', { limits: { fileSize: MAX_SIZE } })
    )
    create(@UploadedFile() file?: { buffer: Buffer }) {
        if (!file) throw new BadRequestException('Choisis une photo')

        return this.photosService.create(file.buffer)
    }
}
