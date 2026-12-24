import { Controller, Get } from '@nestjs/common'
import { Session } from '@thallesp/nestjs-better-auth'
import type { UserSession } from '@thallesp/nestjs-better-auth'
import type { auth } from '../auth/auth'
import type { Me } from './me.type'

@Controller('me')
export class MeController {
    @Get()
    getMe(@Session() session: UserSession<typeof auth>): Me {
        const { id, email, firstName, lastName } = session.user

        return { id, email, firstName, lastName }
    }
}
