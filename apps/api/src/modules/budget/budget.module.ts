import { Module } from '@nestjs/common'
import { ParametresController } from './parametres.controller'
import { PeriodsService } from './periods.service'
import { TypesController } from './types.controller'
import { TypesService } from './types.service'

@Module({
    controllers: [ParametresController, TypesController],
    providers: [PeriodsService, TypesService],
})
export class BudgetModule {}
