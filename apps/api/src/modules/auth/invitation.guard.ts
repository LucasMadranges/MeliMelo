import {
    ForbiddenException,
    Injectable,
    SetMetadata,
    type CanActivate,
    type ExecutionContext,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import type { UserSession } from '@thallesp/nestjs-better-auth'
import type { auth } from './auth'

const ALLOW_INVITED = 'allow-invited'

// Route accessible avec un mot de passe temporaire
export const AllowInvited = () => SetMetadata(ALLOW_INVITED, true)

// Bloque le reste de l'app tant que le mot de passe temporaire est en place
@Injectable()
export class InvitationGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean {
        const { session } = context
            .switchToHttp()
            .getRequest<{ session: UserSession<typeof auth> | null }>()

        if (
            session?.user.invitedAt &&
            !this.reflector.get<boolean>(ALLOW_INVITED, context.getHandler())
        ) {
            throw new ForbiddenException("Choisis d'abord ton mot de passe")
        }

        return true
    }
}
