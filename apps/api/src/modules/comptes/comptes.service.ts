import {
    BadGatewayException,
    ForbiddenException,
    Injectable,
    Logger,
    NotFoundException,
} from '@nestjs/common'
import { hashPassword } from 'better-auth/crypto'
import { and, asc, eq, isNotNull } from 'drizzle-orm'
import { randomInt } from 'node:crypto'
import { db } from '../../database/database'
import { account, session, user } from '../../database/schema'
import { getInvitationExpiry } from '../auth/invitation'
import { invitationMail } from '../mail/invitation'
import { MailService } from '../mail/mail.service'
import { PhotosService } from '../photos/photos.service'
import type { InvitationDto } from './compte.dto'
import type { Compte } from './compte.type'
import { insertUser } from './insert-user'

// Sans les caractères faciles à confondre : 0 et O, 1, l et I
const ALPHABET = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'

const columns = {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    photoId: user.photoId,
    invitedAt: user.invitedAt,
}

const createPassword = () =>
    Array.from({ length: 3 }, () =>
        Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)])
    )
        .map((group) => group.join(''))
        .join('-')

const toCompte = (item: Omit<Compte, 'expiresAt'>): Compte => ({
    ...item,
    expiresAt: item.invitedAt && getInvitationExpiry(item.invitedAt),
})

@Injectable()
export class ComptesService {
    private readonly logger = new Logger(ComptesService.name)

    constructor(
        private readonly mailService: MailService,
        private readonly photosService: PhotosService
    ) {}

    async list(): Promise<Compte[]> {
        const comptes = await db
            .select(columns)
            .from(user)
            .orderBy(asc(user.firstName), asc(user.lastName))

        return comptes.map(toCompte)
    }

    // L'e-mail part avant la fin de la transaction : s'il échoue, rien ne reste
    invite(invitedBy: string, person: InvitationDto): Promise<Compte> {
        return db.transaction(async (transaction) => {
            const password = createPassword()
            const invitedAt = new Date()
            const id = await insertUser(transaction, {
                ...person,
                password,
                role: 'member',
                invitedAt,
            })
            const [created] = await transaction
                .select(columns)
                .from(user)
                .where(eq(user.id, id))

            await this.sendInvitation(invitedBy, created, password, invitedAt)

            return toCompte(created)
        })
    }

    resend(invitedBy: string, id: string): Promise<Compte> {
        return db.transaction(async (transaction) => {
            const password = createPassword()
            const invitedAt = new Date()
            const [updated] = await transaction
                .update(user)
                .set({ invitedAt })
                .where(and(eq(user.id, id), isNotNull(user.invitedAt)))
                .returning(columns)

            if (!updated) throw new NotFoundException('Invitation introuvable')

            await transaction
                .update(account)
                .set({ password: await hashPassword(password) })
                .where(eq(account.userId, id))
            await transaction.delete(session).where(eq(session.userId, id))
            await this.sendInvitation(invitedBy, updated, password, invitedAt)

            return toCompte(updated)
        })
    }

    async remove(currentUserId: string, id: string): Promise<void> {
        if (id === currentUserId) {
            throw new ForbiddenException(
                'Tu ne peux pas supprimer ton propre compte'
            )
        }

        const deleted = await db
            .delete(user)
            .where(eq(user.id, id))
            .returning({ id: user.id })

        if (!deleted.length) throw new NotFoundException('Compte introuvable')

        await this.photosService.removeUnused()
    }

    private async sendInvitation(
        invitedBy: string,
        { firstName, email }: Pick<Compte, 'firstName' | 'email'>,
        password: string,
        invitedAt: Date
    ): Promise<void> {
        const mail = invitationMail({
            firstName,
            invitedBy,
            email,
            password,
            expiresAt: getInvitationExpiry(invitedAt),
            url: process.env.BETTER_AUTH_URL ?? '',
        })

        try {
            await this.mailService.send(email, mail)
        } catch (error) {
            this.logger.error(error instanceof Error ? error.message : error)

            throw new BadGatewayException(
                "L'e-mail n'a pas pu être envoyé, réessaie plus tard"
            )
        }
    }
}
