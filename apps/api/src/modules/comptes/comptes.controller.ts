import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    Param,
    Post,
    UseGuards,
} from '@nestjs/common'
import { Session, type UserSession } from '@thallesp/nestjs-better-auth'
import { AdminGuard } from '../auth/admin.guard'
import type { auth } from '../auth/auth'
import { UserId } from '../auth/user-id.decorator'
import { InvitationDto } from './compte.dto'
import { ComptesService } from './comptes.service'

@Controller('comptes')
@UseGuards(AdminGuard)
export class ComptesController {
    constructor(private readonly comptesService: ComptesService) {}

    @Get()
    list() {
        return this.comptesService.list()
    }

    @Post()
    invite(
        @Session() session: UserSession<typeof auth>,
        @Body() person: InvitationDto
    ) {
        return this.comptesService.invite(session.user.firstName, person)
    }

    @Post(':id/invitation')
    resend(
        @Session() session: UserSession<typeof auth>,
        @Param('id') id: string
    ) {
        return this.comptesService.resend(session.user.firstName, id)
    }

    @Delete(':id')
    @HttpCode(204)
    remove(@UserId() userId: string, @Param('id') id: string) {
        return this.comptesService.remove(userId, id)
    }
}
