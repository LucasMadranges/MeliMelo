import { Logger, Module } from '@nestjs/common'
import { AutresService } from './autres.service'
import { CalendrierController } from './calendrier.controller'
import { CalendrierService } from './calendrier.service'
import { IcloudClient } from './icloud.client'
import { IcloudService } from './icloud.service'

@Module({
    controllers: [CalendrierController],
    providers: [
        AutresService,
        CalendrierService,
        IcloudClient,
        IcloudService,
        Logger,
    ],
})
export class CalendrierModule {}
