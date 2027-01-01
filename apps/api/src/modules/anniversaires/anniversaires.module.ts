import { Module } from '@nestjs/common'
import { PhotosModule } from '../photos/photos.module'
import { AnniversairesController } from './anniversaires.controller'
import { IdeesService } from './idees.service'
import { PersonnesService } from './personnes.service'

@Module({
    imports: [PhotosModule],
    controllers: [AnniversairesController],
    providers: [IdeesService, PersonnesService],
})
export class AnniversairesModule {}
