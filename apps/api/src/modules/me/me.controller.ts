import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common'
import { Session } from '@thallesp/nestjs-better-auth'
import type { UserSession } from '@thallesp/nestjs-better-auth'
import type { auth } from '../auth/auth'
import { AllowInvited } from '../auth/invitation.guard'
import type { Role } from '../comptes/compte.type'
import { MeService } from './me.service'
import type { Me } from './me.type'
import { PasswordDto } from './password.dto'

@Controller('me')
export class MeController {
    constructor(private readonly meService: MeService) {}

    @Get()
    @AllowInvited()
    getMe(@Session() session: UserSession<typeof auth>): Me {
        const { id, email, firstName, lastName, role, invitedAt } = session.user

        return {
            id,
            email,
            firstName,
            lastName,
            role: role as Role,
            mustChangePassword: !!invitedAt,
        }
    }

    @Post('password')
    @AllowInvited()
    @HttpCode(204)
    choosePassword(
        @Session() { user, session }: UserSession<typeof auth>,
        @Body() { password }: PasswordDto
    ) {
        return this.meService.choosePassword(user.id, session.id, password)
    }
}
