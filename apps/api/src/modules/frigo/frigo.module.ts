import { Module } from '@nestjs/common'
import { IngredientsModule } from '../ingredients/ingredients.module'
import { CodesService } from './codes.service'
import { FrigoController } from './frigo.controller'
import { StocksService } from './stocks.service'

@Module({
    imports: [IngredientsModule],
    controllers: [FrigoController],
    providers: [CodesService, StocksService],
    exports: [CodesService, StocksService],
})
export class FrigoModule {}
