import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    Param,
    ParseIntPipe,
    Post,
    Put,
    Query,
} from '@nestjs/common'
import { UserId } from '../auth/user-id.decorator'
import {
    CalendrierDto,
    EvenementDto,
    EvenementLuDto,
    EvenementModifieDto,
    IcloudDto,
    InvitationDto,
    PeriodeDto,
    ReglagesDto,
} from './calendrier.dto'
import { CalendrierService } from './calendrier.service'

@Controller('calendrier')
export class CalendrierController {
    constructor(private readonly calendrierService: CalendrierService) {}

    @Get()
    getPage(@UserId() userId: string, @Query() periode: PeriodeDto) {
        return this.calendrierService.getPage(userId, periode)
    }

    @Get('reglages')
    getReglages(@UserId() userId: string) {
        return this.calendrierService.getReglages(userId)
    }

    @Put('reglages')
    setReglages(@UserId() userId: string, @Body() reglages: ReglagesDto) {
        return this.calendrierService.setReglages(userId, reglages)
    }

    @Put('icloud')
    link(@UserId() userId: string, @Body() login: IcloudDto) {
        return this.calendrierService.link(userId, login)
    }

    @Delete('icloud')
    @HttpCode(204)
    unlink(@UserId() userId: string) {
        return this.calendrierService.unlink(userId)
    }

    @Get('calendriers')
    listCalendars(@UserId() userId: string) {
        return this.calendrierService.listCalendars(userId)
    }

    @Post('calendriers')
    createCalendar(
        @UserId() userId: string,
        @Body() calendrier: CalendrierDto
    ) {
        return this.calendrierService.createCalendar(userId, calendrier)
    }

    @Get('calendriers/:id/partage')
    getSharing(
        @UserId() userId: string,
        @Param('id', ParseIntPipe) id: number
    ) {
        return this.calendrierService.getSharing(userId, id)
    }

    @Post('calendriers/:id/invitations')
    @HttpCode(204)
    invite(
        @UserId() userId: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() invitation: InvitationDto
    ) {
        return this.calendrierService.invite(userId, id, invitation)
    }

    @Post('evenements')
    create(@UserId() userId: string, @Body() evenement: EvenementDto) {
        return this.calendrierService.create(userId, evenement)
    }

    @Put('evenements')
    update(@UserId() userId: string, @Body() evenement: EvenementModifieDto) {
        return this.calendrierService.update(userId, evenement)
    }

    @Delete('evenements')
    @HttpCode(204)
    remove(@UserId() userId: string, @Body() evenement: EvenementLuDto) {
        return this.calendrierService.remove(userId, evenement)
    }
}
