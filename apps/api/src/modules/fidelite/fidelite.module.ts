import { Module } from '@nestjs/common'
import { FideliteController } from './fidelite.controller'
import { FideliteService } from './fidelite.service'

@Module({
    controllers: [FideliteController],
    providers: [FideliteService],
})
export class FideliteModule {}
