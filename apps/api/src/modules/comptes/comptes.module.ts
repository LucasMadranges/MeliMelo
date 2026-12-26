import { Module } from '@nestjs/common'
import { MailService } from '../mail/mail.service'
import { PhotosModule } from '../photos/photos.module'
import { ComptesController } from './comptes.controller'
import { ComptesService } from './comptes.service'

@Module({
    imports: [PhotosModule],
    controllers: [ComptesController],
    providers: [ComptesService, MailService],
})
export class ComptesModule {}
