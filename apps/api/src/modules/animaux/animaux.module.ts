import { Module } from '@nestjs/common'
import { ChatsController } from './chats.controller'
import { ChatsService } from './chats.service'
import { PeseesController } from './pesees.controller'
import { PeseesService } from './pesees.service'
import { ProduitsController } from './produits.controller'
import { ProduitsService } from './produits.service'
import { RendezVousController } from './rendez-vous.controller'
import { RendezVousService } from './rendez-vous.service'
import { SoinsController } from './soins.controller'
import { SoinsService } from './soins.service'
import { PhotosModule } from '../photos/photos.module'

@Module({
    imports: [PhotosModule],
    controllers: [
        ChatsController,
        PeseesController,
        ProduitsController,
        RendezVousController,
        SoinsController,
    ],
    providers: [
        ChatsService,
        PeseesService,
        ProduitsService,
        RendezVousService,
        SoinsService,
    ],
})
export class AnimauxModule {}
