import { Module } from '@nestjs/common'
import { ChargesFixesController } from './charges-fixes.controller'
import { ChargesFixesService } from './charges-fixes.service'
import { EpargnesController } from './epargnes.controller'
import { EpargnesService } from './epargnes.service'
import { ParametresController } from './parametres.controller'
import { PeriodsService } from './periods.service'
import { PochettesController } from './pochettes.controller'
import { PochettesService } from './pochettes.service'
import { RevenusController } from './revenus.controller'
import { RevenusService } from './revenus.service'
import { SuiviController } from './suivi.controller'
import { SuiviService } from './suivi.service'
import { TransactionsController } from './transactions.controller'
import { TransactionsService } from './transactions.service'
import { TypesController } from './types.controller'
import { TypesService } from './types.service'

@Module({
    controllers: [
        ChargesFixesController,
        EpargnesController,
        ParametresController,
        PochettesController,
        RevenusController,
        SuiviController,
        TransactionsController,
        TypesController,
    ],
    providers: [
        ChargesFixesService,
        EpargnesService,
        PeriodsService,
        PochettesService,
        RevenusService,
        SuiviService,
        TransactionsService,
        TypesService,
    ],
})
export class BudgetModule {}
