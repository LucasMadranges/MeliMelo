import { createParamDecorator, type ExecutionContext } from '@nestjs/common'
import type { UserSession } from '@thallesp/nestjs-better-auth'

// Identifiant de la personne connectée
export const UserId = createParamDecorator(
    (_data: unknown, context: ExecutionContext) =>
        context.switchToHttp().getRequest<{ session: UserSession }>().session
            .user.id
)
