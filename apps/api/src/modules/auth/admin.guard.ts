import {
    ForbiddenException,
    Injectable,
    type CanActivate,
    type ExecutionContext,
} from '@nestjs/common'
import type { UserSession } from '@thallesp/nestjs-better-auth'
import type { auth } from './auth'

@Injectable()
export class AdminGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
        const { session } = context
            .switchToHttp()
            .getRequest<{ session: UserSession<typeof auth> | null }>()

        if (session?.user.role !== 'admin') {
            throw new ForbiddenException("Réservé à l'administrateur")
        }

        return true
    }
}
