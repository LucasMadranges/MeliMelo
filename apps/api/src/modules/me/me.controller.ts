import { Body, Controller, Get, HttpCode, Post, Put } from '@nestjs/common'
import { Session } from '@thallesp/nestjs-better-auth'
import type { UserSession } from '@thallesp/nestjs-better-auth'
import type { auth } from '../auth/auth'
import { AllowInvited } from '../auth/invitation.guard'
import { UserId } from '../auth/user-id.decorator'
import type { Role } from '../comptes/compte.type'
import { MeService } from './me.service'
import type { Me } from './me.type'
import { PasswordDto } from './password.dto'
import { NewPasswordDto, ProfileDto } from './profile.dto'

@Controller('me')
export class MeController {
    constructor(private readonly meService: MeService) {}

    @Get()
    @AllowInvited()
    getMe(@Session() session: UserSession<typeof auth>): Me {
        const { id, email, firstName, lastName, role, invitedAt, photoId } =
            session.user

        return {
            id,
            email,
            firstName,
            lastName,
            role: role as Role,
            photoId: photoId ?? null,
            mustChangePassword: !!invitedAt,
        }
    }

    @Put()
    update(@UserId() userId: string, @Body() profile: ProfileDto): Promise<Me> {
        return this.meService.update(userId, profile)
    }

    @Put('password')
    @HttpCode(204)
    changePassword(
        @Session() { user, session }: UserSession<typeof auth>,
        @Body() { currentPassword, password }: NewPasswordDto
    ) {
        return this.meService.changePassword(
            user.id,
            session.id,
            currentPassword,
            password
        )
    }

    // Première connexion, avec un mot de passe temporaire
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
