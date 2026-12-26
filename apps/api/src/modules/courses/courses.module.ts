import { Module } from '@nestjs/common'
import { IngredientsModule } from '../ingredients/ingredients.module'
import { ArticlesService } from './articles.service'
import { CoursesController } from './courses.controller'
import { PlatsPrevusService } from './plats-prevus.service'

@Module({
    imports: [IngredientsModule],
    controllers: [CoursesController],
    providers: [ArticlesService, PlatsPrevusService],
})
export class CoursesModule {}
