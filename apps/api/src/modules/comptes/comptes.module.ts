import { Module } from '@nestjs/common'
import { MailService } from '../mail/mail.service'
import { ComptesController } from './comptes.controller'
import { ComptesService } from './comptes.service'

@Module({
    controllers: [ComptesController],
    providers: [ComptesService, MailService],
})
export class ComptesModule {}
