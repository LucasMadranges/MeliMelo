import {
    BadGatewayException,
    BadRequestException,
    ConflictException,
    ForbiddenException,
    HttpException,
    Injectable,
    Logger,
    NotFoundException,
} from '@nestjs/common'
import { and, asc, eq, notInArray, sql } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { db } from '../../database/database'
import { icloudCalendriers, icloudComptes, user } from '../../database/schema'
import type { CalendrierDto, IcloudDto, InvitationDto } from './calendrier.dto'
import {
    IcloudClient,
    IcloudError,
    type IcloudFailure,
    type Login,
} from './icloud.client'
import { decrypt, encrypt } from './secret'

export type IcloudStatus = 'ok' | 'absent' | 'refuse' | 'indisponible'

const exceptions: Record<IcloudFailure, () => HttpException> = {
    refuse: () => new ConflictException('Reconnecte ton compte iCloud'),
    interdit: () =>
        new ForbiddenException('Tu ne peux pas modifier ce calendrier'),
    conflit: () =>
        new ConflictException('Cet événement a changé, recharge la page'),
    indisponible: () =>
        new BadGatewayException('iCloud ne répond pas, réessaie plus tard'),
}

const columns = {
    id: icloudCalendriers.id,
    name: icloudCalendriers.name,
    color: icloudCalendriers.color,
    isReadOnly: icloudCalendriers.isReadOnly,
    isShared: icloudCalendriers.isShared,
    isShown: icloudCalendriers.isShown,
}

@Injectable()
export class IcloudService {
    constructor(
        private readonly client: IcloudClient,
        private readonly logger: Logger
    ) {}

    // Essaie la connexion avant d'enregistrer
    async link(userId: string, { appleId, password }: IcloudDto) {
        const login = { appleId, password }

        try {
            await this.client.listCalendars(login)
        } catch (error) {
            if (error instanceof IcloudError && error.reason === 'refuse') {
                throw new BadRequestException(
                    'Identifiant ou mot de passe pour application refusé'
                )
            }
            this.fail(error)
        }

        const account = { appleId, password: encrypt(password) }
        const old = await this.findAccount(userId)

        // Un autre compte Apple : ses calendriers n'ont rien à voir
        if (old && old.appleId !== appleId) await this.unlink(userId)

        await db
            .insert(icloudComptes)
            .values({ userId, ...account })
            .onConflictDoUpdate({ target: icloudComptes.userId, set: account })
        await this.write(() => this.sync(userId, login))
    }

    async unlink(userId: string): Promise<void> {
        await db.transaction(async (transaction) => {
            await transaction
                .delete(icloudCalendriers)
                .where(eq(icloudCalendriers.userId, userId))
            await transaction
                .delete(icloudComptes)
                .where(eq(icloudComptes.userId, userId))
        })
    }

    async findAccount(userId: string) {
        const [account] = await db
            .select()
            .from(icloudComptes)
            .where(eq(icloudComptes.userId, userId))

        return account
    }

    async getLogin(userId: string): Promise<Login | null> {
        const account = await this.findAccount(userId)
        if (!account) return null

        try {
            return {
                appleId: account.appleId,
                password: decrypt(account.password),
            }
        } catch (error) {
            // La clé de chiffrement a changé : il faut se reconnecter
            this.logger.error(`Mot de passe iCloud illisible : ${error}`)
            throw new IcloudError('refuse')
        }
    }

    // Une panne d'iCloud ne bloque pas le reste de la page
    async read<T>(
        userId: string,
        action: (login: Login) => Promise<T>
    ): Promise<{ icloud: IcloudStatus; result: T | null }> {
        try {
            const login = await this.getLogin(userId)
            if (!login) return { icloud: 'absent', result: null }

            return { icloud: 'ok', result: await action(login) }
        } catch (error) {
            if (!(error instanceof IcloudError)) throw error
            this.logger.warn(error.message)

            return {
                icloud: error.reason === 'refuse' ? 'refuse' : 'indisponible',
                result: null,
            }
        }
    }

    async write<T>(action: () => Promise<T>): Promise<T> {
        try {
            return await action()
        } catch (error) {
            this.fail(error)
        }
    }

    async requireLogin(userId: string): Promise<Login> {
        const login = await this.write(() => this.getLogin(userId))
        if (!login) throw new ConflictException("Relie d'abord ton iCloud")

        return login
    }

    list(userId: string) {
        return db
            .select(columns)
            .from(icloudCalendriers)
            .where(eq(icloudCalendriers.userId, userId))
            .orderBy(asc(icloudCalendriers.name), asc(icloudCalendriers.id))
    }

    listWithUrls(userId: string) {
        return db
            .select()
            .from(icloudCalendriers)
            .where(eq(icloudCalendriers.userId, userId))
    }

    async get(userId: string, id: number) {
        const calendrier = (await this.listWithUrls(userId)).find(
            (item) => item.id === id
        )
        if (!calendrier) throw new NotFoundException('Calendrier introuvable')

        return calendrier
    }

    // Reprend les noms, les couleurs et les calendriers d'iCloud
    async sync(userId: string, login: Login): Promise<void> {
        const calendars = await this.client.listCalendars(login)

        await db.transaction(async (transaction) => {
            await transaction.delete(icloudCalendriers).where(
                and(
                    eq(icloudCalendriers.userId, userId),
                    notInArray(
                        icloudCalendriers.url,
                        calendars.map(({ url }) => url)
                    )
                )
            )
            if (!calendars.length) return

            await transaction
                .insert(icloudCalendriers)
                .values(calendars.map((calendar) => ({ ...calendar, userId })))
                .onConflictDoUpdate({
                    target: [icloudCalendriers.userId, icloudCalendriers.url],
                    set: {
                        name: sql`excluded.name`,
                        color: sql`excluded.color`,
                        isReadOnly: sql`excluded.is_read_only`,
                        isShared: sql`excluded.is_shared`,
                    },
                })
        })
    }

    async createCalendar(userId: string, calendrier: CalendrierDto) {
        const { name, color, personneId, email } = calendrier
        const login = await this.requireLogin(userId)
        const guest =
            personneId === null
                ? null
                : await this.findEmail(userId, { personneId, email })
        const uid = randomUUID().toUpperCase()

        const created = await this.write(async () => {
            await this.client.createCalendar(login, uid, name, color)
            await this.sync(userId, login)

            return (await this.listWithUrls(userId)).find(({ url }) =>
                url.includes(uid)
            )
        })
        if (!created) throw exceptions.indisponible()

        const { id, url } = created
        const invited =
            guest !== null && (await this.tryInvite(login, url, name, guest))
        if (invited) await this.read(userId, () => this.sync(userId, login))

        return { id, name, invited }
    }

    async getSharing(userId: string, id: number) {
        const { url } = await this.get(userId, id)
        const login = await this.requireLogin(userId)
        const { isOwner, organizer, people } = await this.write(() =>
            this.client.getSharing(login, url)
        )
        const comptes = await db
            .select({
                firstName: user.firstName,
                email: user.email,
                appleId: icloudComptes.appleId,
            })
            .from(user)
            .leftJoin(icloudComptes, eq(icloudComptes.userId, user.id))
        // Le prénom du compte, jamais son adresse
        const getName = (email: string, name: string | null) =>
            comptes.find((compte) =>
                [compte.email, compte.appleId?.toLowerCase()].includes(email)
            )?.firstName ??
            (name?.includes('@') ? null : name) ??
            'Personne invitée'

        return {
            isOwner,
            people: [
                ...(isOwner
                    ? []
                    : [{ name: getName('', organizer), accepted: true }]),
                ...people
                    .filter(
                        ({ email }) => email !== login.appleId.toLowerCase()
                    )
                    .map(({ email, name, accepted }) => ({
                        name: getName(email, name),
                        accepted,
                    })),
            ],
        }
    }

    async invite(userId: string, id: number, invitation: InvitationDto) {
        const { url, name } = await this.get(userId, id)
        const login = await this.requireLogin(userId)
        const email = await this.findEmail(userId, invitation)

        await this.write(() => this.client.invite(login, url, name, email))
        await this.read(userId, () => this.sync(userId, login))
    }

    // Les autres comptes, sans montrer leur identifiant Apple
    async listComptes(userId: string) {
        const comptes = await db
            .select({
                id: user.id,
                firstName: user.firstName,
                photoId: user.photoId,
                appleId: icloudComptes.appleId,
            })
            .from(user)
            .leftJoin(icloudComptes, eq(icloudComptes.userId, user.id))
            .orderBy(asc(user.firstName))

        return comptes
            .filter(({ id }) => id !== userId)
            .map(({ appleId, ...compte }) => ({
                ...compte,
                isLinked: appleId !== null,
            }))
    }

    // L'iCloud relié passe avant l'e-mail saisi
    private async findEmail(
        userId: string,
        { personneId, email }: InvitationDto
    ): Promise<string> {
        const comptes = await this.listComptes(userId)

        if (!comptes.some(({ id }) => id === personneId)) {
            throw new NotFoundException('Compte introuvable')
        }

        const found = (await this.findAccount(personneId))?.appleId ?? email
        if (!found) throw new BadRequestException("Il manque l'e-mail iCloud")

        return found
    }

    // Le calendrier existe déjà : un échec n'annule pas sa création
    private async tryInvite(
        login: Login,
        url: string,
        name: string,
        email: string
    ): Promise<boolean> {
        try {
            await this.client.invite(login, url, name, email)
            return true
        } catch (error) {
            if (!(error instanceof IcloudError)) throw error
            this.logger.warn(error.message)
            return false
        }
    }

    private fail(error: unknown): never {
        if (!(error instanceof IcloudError)) throw error
        this.logger.warn(error.message)

        throw exceptions[error.reason]()
    }
}
