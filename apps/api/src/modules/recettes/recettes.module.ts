import { Module } from '@nestjs/common'
import { PhotosModule } from '../photos/photos.module'
import { PlatsController } from './plats.controller'
import { PlatsService } from './plats.service'
import { RepasController } from './repas.controller'
import { RepasService } from './repas.service'

@Module({
    imports: [PhotosModule],
    controllers: [PlatsController, RepasController],
    providers: [PlatsService, RepasService],
})
export class RecettesModule {}
