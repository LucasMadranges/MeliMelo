import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common'
import { eq, inArray } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { db } from '../../database/database'
import { calendrierSettings, icloudCalendriers } from '../../database/schema'
import { addDays } from '../budget/period'
import { AutresService } from './autres.service'
import type {
    CalendrierDto,
    EvenementDto,
    EvenementLuDto,
    EvenementModifieDto,
    IcloudDto,
    InvitationDto,
    PeriodeDto,
    ReglagesDto,
} from './calendrier.dto'
import type { EvenementFields, EvenementLu } from './calendrier.type'
import { IcloudClient, type Login } from './icloud.client'
import { IcloudService } from './icloud.service'
import { createIcs, isRecurring, readEvents, updateIcs, withUid } from './ics'

const MAX_DAYS = 62
// Évite de tout relire en passant d'un mois à l'autre
const CACHE = 60 * 1000

@Injectable()
export class CalendrierService {
    // Vidée à chaque changement, pour toutes les personnes : un calendrier
    // partagé est lu par plusieurs comptes
    private readonly cache = new Map<
        string,
        { evenements: EvenementLu[]; expiresAt: number }
    >()

    constructor(
        private readonly icloudService: IcloudService,
        private readonly autresService: AutresService,
        private readonly client: IcloudClient
    ) {}

    async getPage(userId: string, { from, to }: PeriodeDto) {
        if (to < from || to > addDays(from, MAX_DAYS - 1)) {
            throw new BadRequestException("La période n'est pas valide")
        }

        const [{ icloud, result }, autres, calendriers] = await Promise.all([
            this.icloudService.read(userId, (login) =>
                this.listEvenements(userId, login, from, to)
            ),
            this.autresService.list(userId, from, to),
            this.icloudService.list(userId),
        ])

        return { icloud, evenements: result ?? [], autres, calendriers }
    }

    async getReglages(userId: string) {
        const { icloud } = await this.icloudService.read(userId, (login) =>
            this.icloudService.sync(userId, login)
        )
        const [account, calendriers, autres, comptes] = await Promise.all([
            this.icloudService.findAccount(userId),
            this.icloudService.list(userId),
            this.autresService.getSettings(userId),
            this.icloudService.listComptes(userId),
        ])

        return {
            appleId: account?.appleId ?? null,
            icloud,
            calendriers,
            autres,
            comptes,
        }
    }

    async setReglages(
        userId: string,
        { shown, anniversaires, chats, repas }: ReglagesDto
    ): Promise<void> {
        const settings = { anniversaires, chats, repas }

        await db.transaction(async (transaction) => {
            await transaction
                .insert(calendrierSettings)
                .values({ userId, ...settings })
                .onConflictDoUpdate({
                    target: calendrierSettings.userId,
                    set: settings,
                })
            await transaction
                .update(icloudCalendriers)
                .set({ isShown: inArray(icloudCalendriers.id, shown) })
                .where(eq(icloudCalendriers.userId, userId))
        })
        this.cache.clear()
    }

    async link(userId: string, login: IcloudDto): Promise<void> {
        await this.icloudService.link(userId, login)
        this.cache.clear()
    }

    async unlink(userId: string): Promise<void> {
        await this.icloudService.unlink(userId)
        this.cache.clear()
    }

    listCalendars(userId: string) {
        return this.icloudService.list(userId)
    }

    createCalendar(userId: string, calendrier: CalendrierDto) {
        return this.icloudService.createCalendar(userId, calendrier)
    }

    getSharing(userId: string, id: number) {
        return this.icloudService.getSharing(userId, id)
    }

    invite(userId: string, id: number, invitation: InvitationDto) {
        return this.icloudService.invite(userId, id, invitation)
    }

    async create(userId: string, evenement: EvenementDto): Promise<void> {
        const fields = this.toFields(evenement)
        const calendrier = await this.getWritable(
            userId,
            evenement.calendrierId
        )
        const login = await this.icloudService.requireLogin(userId)
        const uid = randomUUID().toUpperCase()

        await this.change(() =>
            this.client.create(
                login,
                calendrier.url,
                uid,
                createIcs(uid, fields)
            )
        )
    }

    async update(
        userId: string,
        evenement: EvenementModifieDto
    ): Promise<void> {
        const fields = this.toFields(evenement)
        const target = await this.getWritable(userId, evenement.calendrierId)
        const { login, source, url, etag, ics } = await this.getCurrent(
            userId,
            evenement
        )
        const changed = updateIcs(ics, fields)

        if (source.id === target.id) {
            await this.change(() =>
                this.client.update(login, url, etag, changed)
            )
            return
        }

        // Ajouté au nouveau calendrier avant d'être retiré de l'ancien
        const uid = randomUUID().toUpperCase()
        await this.change(async () => {
            await this.client.create(
                login,
                target.url,
                uid,
                withUid(changed, uid)
            )
            await this.client.remove(login, url, etag)
        })
    }

    async remove(userId: string, evenement: EvenementLuDto): Promise<void> {
        const { login, url, etag } = await this.getCurrent(userId, evenement)

        await this.change(() => this.client.remove(login, url, etag))
    }

    private async listEvenements(
        userId: string,
        login: Login,
        from: string,
        to: string
    ): Promise<EvenementLu[]> {
        const key = `${userId} ${from} ${to}`
        const cached = this.cache.get(key)
        if (cached && cached.expiresAt > Date.now()) return cached.evenements

        const calendriers = (
            await this.icloudService.listWithUrls(userId)
        ).filter(({ isShown }) => isShown)
        // Un jour de plus de chaque côté, pour les fuseaux horaires
        const start = `${addDays(from, -1)}T00:00:00.000Z`
        const end = `${addDays(to, 2)}T00:00:00.000Z`
        const lists = await Promise.all(
            calendriers.map(async ({ id, url: calendarUrl }) => {
                const events = await this.client.listEvents(
                    login,
                    calendarUrl,
                    start,
                    end
                )

                return events.flatMap(({ url, etag, ics }) =>
                    readEvents(ics, from, to).map((event) => ({
                        ...event,
                        calendrierId: id,
                        url,
                        etag,
                    }))
                )
            })
        )
        const evenements = lists
            .flat()
            .sort((a, b) => a.start.localeCompare(b.start))

        for (const [old, { expiresAt }] of this.cache) {
            if (expiresAt <= Date.now()) this.cache.delete(old)
        }
        this.cache.set(key, { evenements, expiresAt: Date.now() + CACHE })

        return evenements
    }

    private async getWritable(userId: string, id: number) {
        const calendrier = await this.icloudService.get(userId, id)

        if (calendrier.isReadOnly) {
            throw new ForbiddenException('Ce calendrier est en lecture seule')
        }

        return calendrier
    }

    // Relit l'événement : il a pu changer sur l'iPhone
    private async getCurrent(userId: string, sent: EvenementLuDto) {
        // new URL() retire les « .. » qui sortiraient du calendrier
        const url = URL.canParse(sent.url) ? new URL(sent.url).href : ''
        const source = (await this.icloudService.listWithUrls(userId)).find(
            (calendrier) => url.startsWith(calendrier.url)
        )
        if (!source) throw new NotFoundException('Événement introuvable')
        await this.getWritable(userId, source.id)

        const login = await this.icloudService.requireLogin(userId)
        const current = await this.icloudService.write(() =>
            this.client.getEvent(login, source.url, url)
        )

        if (!current || current.etag !== sent.etag) {
            this.cache.clear()
            throw new ConflictException(
                'Cet événement a changé, recharge la page'
            )
        }
        if (isRecurring(current.ics)) {
            throw new ConflictException(
                'Un événement répété se modifie depuis ton iPhone'
            )
        }

        return { login, source, url, ...current }
    }

    private async change(action: () => Promise<void>): Promise<void> {
        try {
            await this.icloudService.write(action)
        } finally {
            this.cache.clear()
        }
    }

    private toFields(evenement: EvenementDto): EvenementFields {
        const { title, start, end, startTime, endTime, place, notes, alert } =
            evenement
        const isAllDay = startTime === null && endTime === null

        if (!isAllDay && (startTime === null || endTime === null)) {
            throw new BadRequestException("Il manque l'heure")
        }
        if (`${end} ${endTime ?? ''}` < `${start} ${startTime ?? ''}`) {
            throw new BadRequestException('La fin est avant le début')
        }

        return { title, start, end, startTime, endTime, place, notes, alert }
    }
}
