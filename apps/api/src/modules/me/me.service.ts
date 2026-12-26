import {
    BadRequestException,
    ForbiddenException,
    Injectable,
} from '@nestjs/common'
import { hashPassword, verifyPassword } from 'better-auth/crypto'
import { and, eq, ne } from 'drizzle-orm'
import { db } from '../../database/database'
import { conflictOn } from '../../database/errors'
import { account, session, user } from '../../database/schema'
import { isInvitationExpired } from '../auth/invitation'
import type { Transaction } from '../comptes/insert-user'
import { PhotosService } from '../photos/photos.service'
import type { Me } from './me.type'
import type { ProfileDto } from './profile.dto'

@Injectable()
export class MeService {
    constructor(private readonly photosService: PhotosService) {}

    async update(
        userId: string,
        { currentPassword, ...profile }: ProfileDto
    ): Promise<Me> {
        const email = profile.email.toLowerCase()
        const isSameEmail = await db.$count(
            user,
            and(eq(user.id, userId), eq(user.email, email))
        )

        // Évite de perdre son compte sur un téléphone laissé ouvert
        if (!isSameEmail) await this.checkPassword(userId, currentPassword)

        const [updated] = await db
            .update(user)
            .set({
                ...profile,
                email,
                name: `${profile.firstName} ${profile.lastName}`,
            })
            .where(eq(user.id, userId))
            .returning({
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                role: user.role,
                photoId: user.photoId,
            })
            .catch(
                conflictOn('unique', 'Un compte existe déjà avec cet e-mail')
            )
            .catch(conflictOn('foreignKey', 'Photo introuvable'))

        await this.photosService.removeUnused()

        return { ...updated, mustChangePassword: false }
    }

    async changePassword(
        userId: string,
        sessionId: string,
        currentPassword: string,
        password: string
    ): Promise<void> {
        await this.checkPassword(userId, currentPassword)

        const hash = await hashPassword(password)

        await db.transaction((transaction) =>
            this.savePassword(transaction, userId, sessionId, hash)
        )
    }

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
            await this.savePassword(transaction, userId, sessionId, hash)
            await transaction
                .update(user)
                .set({ invitedAt: null })
                .where(eq(user.id, userId))
        })
    }

    // Enregistre le mot de passe et déconnecte les autres appareils
    private async savePassword(
        transaction: Transaction,
        userId: string,
        sessionId: string,
        hash: string
    ): Promise<void> {
        await transaction
            .update(account)
            .set({ password: hash })
            .where(eq(account.userId, userId))
        await transaction
            .delete(session)
            .where(and(eq(session.userId, userId), ne(session.id, sessionId)))
    }

    // 400 et non 401, qui ferait croire à une session expirée
    private async checkPassword(userId: string, password = ''): Promise<void> {
        const [current] = await db
            .select({ hash: account.password })
            .from(account)
            .where(eq(account.userId, userId))

        if (
            !current?.hash ||
            !(await verifyPassword({ hash: current.hash, password }))
        ) {
            throw new BadRequestException(
                "Le mot de passe actuel n'est pas bon"
            )
        }
    }
}
