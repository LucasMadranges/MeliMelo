import { Module } from '@nestjs/common'
import { FrigoModule } from '../frigo/frigo.module'
import { IngredientsModule } from '../ingredients/ingredients.module'
import { ArticlesService } from './articles.service'
import { CoursesController } from './courses.controller'
import { PlatsPrevusService } from './plats-prevus.service'

@Module({
    imports: [FrigoModule, IngredientsModule],
    controllers: [CoursesController],
    providers: [ArticlesService, PlatsPrevusService],
    exports: [ArticlesService],
})
export class CoursesModule {}
