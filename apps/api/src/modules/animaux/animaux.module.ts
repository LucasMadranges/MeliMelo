import { Module } from '@nestjs/common'
import { ChatsController } from './chats.controller'
import { ChatsService } from './chats.service'
import { PeseesController } from './pesees.controller'
import { PeseesService } from './pesees.service'
import { PhotosController } from './photos.controller'
import { PhotosService } from './photos.service'
import { ProduitsController } from './produits.controller'
import { ProduitsService } from './produits.service'
import { RendezVousController } from './rendez-vous.controller'
import { RendezVousService } from './rendez-vous.service'
import { SoinsController } from './soins.controller'
import { SoinsService } from './soins.service'
import { StorageModule } from '../storage/storage.module'

@Module({
    imports: [StorageModule],
    controllers: [
        ChatsController,
        PeseesController,
        PhotosController,
        ProduitsController,
        RendezVousController,
        SoinsController,
    ],
    providers: [
        ChatsService,
        PeseesService,
        PhotosService,
        ProduitsService,
        RendezVousService,
        SoinsService,
    ],
})
export class AnimauxModule {}
