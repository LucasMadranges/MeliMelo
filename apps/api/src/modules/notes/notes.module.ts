import { Module } from '@nestjs/common'
import { PhotosModule } from '../photos/photos.module'
import { DirectService } from './direct.service'
import { NotesController } from './notes.controller'
import { NotesService } from './notes.service'

@Module({
    imports: [PhotosModule],
    controllers: [NotesController],
    providers: [NotesService, DirectService],
})
export class NotesModule {}
