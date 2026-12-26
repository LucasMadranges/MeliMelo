import { Module } from '@nestjs/common'
import { ActivitesController } from './activites.controller'
import { ActivitesService } from './activites.service'
import { ExercicesController } from './exercices.controller'
import { ExercicesService } from './exercices.service'
import { ParametresController } from './parametres.controller'
import { ParametresService } from './parametres.service'
import { ProgrammesController } from './programmes.controller'
import { ProgrammesService } from './programmes.service'

@Module({
    controllers: [
        ActivitesController,
        ExercicesController,
        ParametresController,
        ProgrammesController,
    ],
    providers: [
        ActivitesService,
        ExercicesService,
        ParametresService,
        ProgrammesService,
    ],
})
export class FitnessModule {}
