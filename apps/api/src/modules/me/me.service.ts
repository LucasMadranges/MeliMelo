import {
    BadRequestException,
    ForbiddenException,
    Injectable,
} from '@nestjs/common'
import { hashPassword, verifyPassword } from 'better-auth/crypto'
import { and, eq, ne } from 'drizzle-orm'
import { db } from '../../database/database'
import { account, session, user } from '../../database/schema'
import { isInvitationExpired } from '../auth/invitation'

@Injectable()
export class MeService {
    // Remplace le mot de passe temporaire à la première connexion
    async choosePassword(
        userId: string,
        sessionId: string,
        password: string
    ): Promise<void> {
        const [current] = await db
            .select({ invitedAt: user.invitedAt, hash: account.password })
            .from(user)
            .innerJoin(account, eq(account.userId, user.id))
            .where(eq(user.id, userId))

        if (!current?.invitedAt) {
            throw new ForbiddenException("Aucune invitation n'est en cours")
        }

        if (isInvitationExpired(current.invitedAt)) {
            throw new ForbiddenException(
                'Ton invitation a expiré, demande-en une nouvelle'
            )
        }

        if (await verifyPassword({ hash: current.hash ?? '', password })) {
            throw new BadRequestException(
                'Choisis un mot de passe différent du temporaire'
            )
        }

        const hash = await hashPassword(password)

        await db.transaction(async (transaction) => {
            await transaction
                .update(account)
                .set({ password: hash })
                .where(eq(account.userId, userId))
            await transaction
                .update(user)
                .set({ invitedAt: null })
                .where(eq(user.id, userId))
            await transaction
                .delete(session)
                .where(
                    and(eq(session.userId, userId), ne(session.id, sessionId))
                )
        })
    }
}
