import { Module } from '@nestjs/common'
import { CoursesModule } from '../courses/courses.module'
import { PhotosModule } from '../photos/photos.module'
import { MedicamentsService } from './medicaments.service'
import { OfficielsService } from './officiels.service'
import { PharmacieController } from './pharmacie.controller'

@Module({
    imports: [CoursesModule, PhotosModule],
    controllers: [PharmacieController],
    providers: [MedicamentsService, OfficielsService],
})
export class PharmacieModule {}
