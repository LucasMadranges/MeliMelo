import { Controller, Get } from '@nestjs/common'
import { Session } from '@thallesp/nestjs-better-auth'
import type { UserSession } from '@thallesp/nestjs-better-auth'

@Controller('me')
export class MeController {
    @Get()
    getMe(@Session() session: UserSession): { id: string; name: string } {
        return { id: session.user.id, name: session.user.name }
    }
}
