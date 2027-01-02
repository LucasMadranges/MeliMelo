import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
    type Api,
    createTestApp,
    createTestUser,
    signInAs,
    type TestApp,
} from '../../../test/app'
import { db } from '../../database/database'
import {
    chats,
    icloudComptes,
    personnes,
    plats,
    rendezVous,
    repas,
    user,
} from '../../database/schema'
import { IcloudClient, IcloudError, type Login } from './icloud.client'
import { createIcs } from './ics'

interface Item {
    id: number
    name: string
    isShown: boolean
    isShared: boolean
}

interface Reglages {
    appleId: string | null
    icloud: string
    calendriers: Item[]
    autres: Record<string, boolean>
    comptes: { id: string; firstName: string; isLinked: boolean }[]
}

interface Page {
    icloud: string
    evenements: { url: string; etag: string; title: string; start: string }[]
    autres: object[]
    calendriers: Item[]
}

const host = 'https://icloud.test'
const password = 'abcd-efgh-ijkl-mnop'
const fields = {
    title: 'Dentiste',
    start: '2027-01-12',
    end: '2027-01-12',
    startTime: '09:30',
    endTime: '10:15',
    place: null,
    notes: null,
    alert: 60,
}

/* eslint-disable @typescript-eslint/require-await */
// iCloud en mémoire : un compte par adresse, tous avec le même mot de passe
const icloud = {
    failure: null as IcloudError | null,
    shareFails: false,
    reads: [] as string[],
    calendars: new Map<
        string,
        { owner: string; name: string; isReadOnly: boolean; guests: string[] }
    >(),
    events: new Map<string, { ics: string; etag: string }>(),
    version: 0,
}

const check = (login: Login) => {
    if (icloud.failure) throw icloud.failure
    if (login.password !== password) throw new IcloudError('refuse')
}

const put = (url: string, ics: string) =>
    icloud.events.set(url, { ics, etag: `"${++icloud.version}"` })

const fake: Omit<IcloudClient, never> = {
    listCalendars: async (login) => {
        check(login)
        return [...icloud.calendars]
            .filter(([, { owner }]) => owner === login.appleId)
            .map(([url, calendar]) => ({
                url,
                name: calendar.name,
                color: '#1F5C57',
                isReadOnly: calendar.isReadOnly,
                isShared: calendar.guests.length > 0,
            }))
    },
    listEvents: async (login, calendarUrl) => {
        check(login)
        icloud.reads.push(calendarUrl)
        return [...icloud.events]
            .filter(([url]) => url.startsWith(calendarUrl))
            .map(([url, event]) => ({ url, ...event }))
    },
    getEvent: async (login, _calendarUrl, url) => {
        check(login)
        return icloud.events.get(url) ?? null
    },
    create: async (login, calendarUrl, uid, ics) => {
        check(login)
        put(`${calendarUrl}${uid}.ics`, ics)
    },
    update: async (login, url, _etag, ics) => {
        check(login)
        put(url, ics)
    },
    remove: async (login, url) => {
        check(login)
        icloud.events.delete(url)
    },
    createCalendar: async (login, uid, name) => {
        check(login)
        icloud.calendars.set(`${host}/${login.appleId}/${uid}/`, {
            owner: login.appleId,
            name,
            isReadOnly: false,
            guests: [],
        })
    },
    getSharing: async (login, url) => {
        check(login)
        const { guests } = icloud.calendars.get(url)!
        return {
            isShared: guests.length > 0,
            isOwner: true,
            isReadOnly: false,
            organizer: null,
            people: guests.map((email) => ({
                email,
                name: null,
                accepted: false,
            })),
        }
    },
    invite: async (login, url, _name, email) => {
        check(login)
        if (icloud.shareFails) throw new IcloudError('indisponible')
        icloud.calendars.get(url)!.guests.push(email)
    },
}

describe('Calendrier', () => {
    let app: TestApp
    let alice: Api
    let bob: Api

    const link = (api: Api, appleId: string, secret = password) =>
        api('put', 'icloud', { appleId, password: secret })
    const getReglages = async (api: Api) =>
        (await api<Reglages>('get', 'reglages')).body
    const getPage = async (api: Api, from = '2027-01-01', to = '2027-01-31') =>
        (await api<Page>('get', `?from=${from}&to=${to}`)).body
    const getId = async (api: Api, name: string) =>
        (await getReglages(api)).calendriers.find((item) => item.name === name)!
            .id
    const addCalendar = (owner: string, name: string, isReadOnly = false) =>
        icloud.calendars.set(`${host}/${owner}/${name}/`, {
            owner,
            name,
            isReadOnly,
            guests: [],
        })
    const addEvent = async () => {
        const calendrierId = await getId(alice, 'Perso')
        const { status } = await alice('post', 'evenements', {
            calendrierId,
            ...fields,
        })
        expect(status).toBe(201)
        const [event] = (await getPage(alice)).evenements

        return { calendrierId, url: event.url, etag: event.etag }
    }

    beforeAll(async () => {
        app = await createTestApp()
        Object.assign(app.get(IcloudClient, { strict: false }), fake)
    })

    beforeEach(async () => {
        await db.delete(user)
        for (const table of [repas, plats, chats, personnes]) {
            await db.delete(table)
        }
        icloud.failure = null
        icloud.shareFails = false
        icloud.reads = []
        icloud.calendars.clear()
        icloud.events.clear()
        addCalendar('alice@icloud.test', 'Perso')
        addCalendar('alice@icloud.test', 'Travail')
        addCalendar('alice@icloud.test', 'Fériés', true)
        addCalendar('bob@icloud.test', 'Bob')
        await createTestUser('Alice')
        await createTestUser('Bob')
        alice = await signInAs(app, 'Alice', 'calendrier')
        bob = await signInAs(app, 'Bob', 'calendrier')
        expect((await link(alice, 'alice@icloud.test')).status).toBe(200)
    })

    afterAll(() => app.close())

    it('demande une connexion', async () => {
        await request(app.getHttpServer())
            .get('/api/calendrier/reglages')
            .expect(401)
    })

    describe('connexion à iCloud', () => {
        it("refuse un mauvais mot de passe sans l'enregistrer", async () => {
            expect(await link(bob, 'bob@icloud.test', 'faux')).toMatchObject({
                status: 400,
            })
            expect(await getReglages(bob)).toMatchObject({
                appleId: null,
                icloud: 'absent',
                calendriers: [],
            })
        })

        it('ne montre le mot de passe nulle part', async () => {
            const [saved] = await db.select().from(icloudComptes)

            expect(saved.password).not.toContain(password)
            expect(JSON.stringify(await getReglages(alice))).not.toContain(
                saved.password
            )
        })

        it("cache à Bob l'identifiant et les calendriers d'Alice", async () => {
            const reglages = await getReglages(bob)

            expect(reglages.comptes).toMatchObject([
                { firstName: 'Alice', isLinked: true },
            ])
            expect(JSON.stringify(reglages)).not.toContain('alice@icloud')
        })

        it('déconnecte et oublie les calendriers', async () => {
            expect((await alice('delete', 'icloud')).status).toBe(204)
            expect(await getReglages(alice)).toMatchObject({
                appleId: null,
                calendriers: [],
            })
        })
    })

    describe('réglages', () => {
        it('choisit ce qui est affiché', async () => {
            await addEvent()
            const travail = await getId(alice, 'Travail')
            icloud.reads = []
            const { status } = await alice('put', 'reglages', {
                shown: [travail],
                anniversaires: false,
                chats: true,
                repas: true,
            })
            expect(status).toBe(200)

            expect((await getPage(alice)).evenements).toEqual([])
            expect(icloud.reads).toEqual([`${host}/alice@icloud.test/Travail/`])
            const reglages = await getReglages(alice)
            expect(
                reglages.calendriers.filter(({ isShown }) => isShown)
            ).toMatchObject([{ name: 'Travail' }])
            expect(reglages.autres).toEqual({
                anniversaires: false,
                chats: true,
                repas: true,
            })
        })

        it('suit les calendriers ajoutés et supprimés dans iCloud', async () => {
            icloud.calendars.delete(`${host}/alice@icloud.test/Travail/`)
            addCalendar('alice@icloud.test', 'Sport')

            expect(
                (await getReglages(alice)).calendriers.map(({ name }) => name)
            ).toEqual(['Fériés', 'Perso', 'Sport'])
        })
    })

    describe('lecture', () => {
        it('limite la période à 62 jours', async () => {
            for (const query of [
                'from=2027-01-01&to=2027-03-04',
                'from=2027-01-02&to=2027-01-01',
                'from=hier&to=2027-01-01',
            ]) {
                expect((await alice('get', `?${query}`)).status).toBe(400)
            }
        })

        it('garde les événements en mémoire quelques minutes', async () => {
            await getPage(alice)
            const count = icloud.reads.length
            await getPage(alice)

            expect(icloud.reads.length).toBe(count)
        })

        it.each([
            ['refuse', 'refuse'],
            ['indisponible', 'indisponible'],
        ] as const)('reste utilisable si iCloud : %s', async (reason, icl) => {
            icloud.failure = new IcloudError(reason)

            expect(await getPage(alice)).toMatchObject({
                icloud: icl,
                evenements: [],
            })
            expect((await getPage(alice)).calendriers).toHaveLength(3)
            expect(
                (await alice<Item[]>('get', 'calendriers')).body
            ).toHaveLength(3)
        })

        it('ajoute anniversaires, chats et repas, même sans iCloud', async () => {
            await db.insert(personnes).values({
                name: 'Lou',
                day: 12,
                month: 1,
                year: 1997,
                groupe: 'amis',
            })
            const [chat] = await db
                .insert(chats)
                .values({
                    name: 'Moka',
                    birthDate: '2024-01-01',
                    sex: 'femelle',
                    sterilized: true,
                })
                .returning()
            await db.insert(rendezVous).values({
                chatId: chat.id,
                reason: 'Vaccin',
                date: '2027-01-14',
                time: '14:30',
                vet: 'Clinique',
            })
            const [plat] = await db
                .insert(plats)
                .values({
                    name: 'Gratin',
                    category: 'plat',
                    servings: 2,
                })
                .returning()
            await db.insert(repas).values({
                date: '2027-01-13',
                moment: 'soir',
                platId: plat.id,
                servings: 2,
            })
            await bob('put', 'reglages', {
                shown: [],
                anniversaires: true,
                chats: true,
                repas: true,
            })

            const page = await getPage(bob)
            expect(page.icloud).toBe('absent')
            expect(page.calendriers).toEqual([])
            expect(page.autres).toMatchObject([
                {
                    kind: 'anniversaire',
                    title: 'Anniversaire de Lou',
                    details: '30 ans',
                    date: '2027-01-12',
                },
                { kind: 'repas', title: 'Gratin', details: 'Repas du soir' },
                {
                    kind: 'chat',
                    title: 'Moka : Vaccin',
                    details: 'Clinique',
                    time: '14:30',
                    path: `/animaux/${chat.id}/rendez-vous`,
                },
            ])
            // Les repas sont masqués au départ
            expect((await getPage(alice)).autres).toHaveLength(2)
            expect(
                (await getPage(bob, '2026-12-28', '2027-01-11')).autres
            ).toEqual([])
        })
    })

    describe('événements', () => {
        it('ajoute, modifie et supprime', async () => {
            const event = await addEvent()
            expect((await getPage(alice)).evenements).toMatchObject([
                { ...fields, calendrierId: event.calendrierId },
            ])

            expect(
                await alice('put', 'evenements', {
                    ...event,
                    ...fields,
                    title: 'Dentiste Julie',
                })
            ).toMatchObject({ status: 200 })
            const [changed] = (await getPage(alice)).evenements
            expect(changed.title).toBe('Dentiste Julie')

            const old = await alice('delete', 'evenements', event)
            expect(old.status).toBe(409)
            expect((await alice('delete', 'evenements', changed)).status).toBe(
                204
            )
            expect((await getPage(alice)).evenements).toEqual([])
        })

        it.each([
            [{ end: '2027-01-11' }],
            [{ endTime: '09:00' }],
            [{ endTime: null }],
            [{ title: ' ' }],
            [{ startTime: '25:00' }],
        ])('refuse %j', async (change) => {
            const calendrierId = await getId(alice, 'Perso')
            const body = { calendrierId, ...fields, ...change }

            expect((await alice('post', 'evenements', body)).status).toBe(400)
        })

        it("protège les calendriers des autres et ceux qu'on ne peut que lire", async () => {
            const event = await addEvent()
            await link(bob, 'bob@icloud.test')
            const bobId = await getId(bob, 'Bob')
            const post = async (api: Api, calendrierId: number) =>
                (await api('post', 'evenements', { calendrierId, ...fields }))
                    .status

            expect(await post(alice, bobId)).toBe(404)
            expect(await post(alice, await getId(alice, 'Fériés'))).toBe(403)
            for (const url of [
                event.url,
                `${host}/bob@icloud.test/Bob/../../alice@icloud.test/Perso/1.ics`,
                'https://ailleurs.test/1.ics',
                'bizarre',
            ]) {
                expect(
                    (await bob('delete', 'evenements', { ...event, url }))
                        .status
                ).toBe(404)
            }
            expect(icloud.events.size).toBe(1)
        })

        it("laisse les événements répétés à l'iPhone", async () => {
            const url = `${host}/alice@icloud.test/Perso/r.ics`
            put(
                url,
                createIcs('r', fields).replace(
                    'SUMMARY',
                    'RRULE:FREQ=WEEKLY\r\nSUMMARY'
                )
            )
            const [event] = (await getPage(alice)).evenements
            const calendrierId = await getId(alice, 'Perso')
            const body = { ...fields, calendrierId, url, etag: event.etag }

            expect((await alice('put', 'evenements', body)).status).toBe(409)
            expect((await alice('delete', 'evenements', body)).status).toBe(409)
        })

        it('change un événement de calendrier', async () => {
            const event = await addEvent()
            const calendrierId = await getId(alice, 'Travail')
            await alice('put', 'evenements', {
                ...event,
                ...fields,
                calendrierId,
            })

            expect([...icloud.events.keys()]).toEqual([
                expect.stringContaining('/Travail/'),
            ])
            expect((await getPage(alice)).evenements).toMatchObject([
                { title: 'Dentiste', calendrierId },
            ])
        })

        it('prévient quand iCloud ne répond pas', async () => {
            const calendrierId = await getId(alice, 'Perso')
            const post = () =>
                alice('post', 'evenements', { calendrierId, ...fields })

            icloud.failure = new IcloudError('indisponible')
            expect((await post()).status).toBe(502)
            icloud.failure = new IcloudError('refuse')
            expect(await post()).toMatchObject({
                status: 409,
                body: { message: 'Reconnecte ton compte iCloud' },
            })
        })
    })

    describe('partage', () => {
        const nouveau = {
            name: 'Travaux',
            color: '#DA983D',
            personneId: null as string | null,
            email: null as string | null,
        }
        const getBob = async () => (await getReglages(alice)).comptes[0]

        it('crée un calendrier pour soi', async () => {
            const { status, body } = await alice<{ invited: boolean }>(
                'post',
                'calendriers',
                nouveau
            )

            expect(status).toBe(201)
            expect(body).toMatchObject({ name: 'Travaux', invited: false })
            expect(await getId(alice, 'Travaux')).toBeTruthy()
        })

        it("invite un compte relié à iCloud sans montrer l'adresse", async () => {
            await link(bob, 'bob@icloud.test')
            const { id } = await getBob()
            const created = await alice<{ id: number; invited: boolean }>(
                'post',
                'calendriers',
                { ...nouveau, personneId: id }
            )
            expect(created.body.invited).toBe(true)

            const sharing = await alice(
                'get',
                `calendriers/${created.body.id}/partage`
            )
            expect(sharing.body).toEqual({
                isOwner: true,
                people: [{ name: 'Bob', accepted: false }],
            })
            expect(
                (await getReglages(alice)).calendriers.find(
                    ({ name }) => name === 'Travaux'
                )!.isShared
            ).toBe(true)
        })

        it("demande l'e-mail iCloud si le compte n'est pas relié", async () => {
            const { id } = await getBob()
            const calendrierId = await getId(alice, 'Perso')
            const invite = (email: string | null, personneId = id) =>
                alice('post', `calendriers/${calendrierId}/invitations`, {
                    personneId,
                    email,
                })

            expect((await invite(null)).status).toBe(400)
            expect((await invite('pas un e-mail')).status).toBe(400)
            expect((await invite('b@icloud.test', 'inconnu')).status).toBe(404)
            expect((await invite('b@icloud.test')).status).toBe(204)
            expect(
                icloud.calendars.get(`${host}/alice@icloud.test/Perso/`)!.guests
            ).toEqual(['b@icloud.test'])
        })

        it("garde le calendrier si l'invitation échoue", async () => {
            icloud.shareFails = true
            const { id } = await getBob()
            const { status, body } = await alice('post', 'calendriers', {
                ...nouveau,
                personneId: id,
                email: 'b@icloud.test',
            })

            expect(status).toBe(201)
            expect(body).toMatchObject({ invited: false })
        })

        it("ne crée rien s'il manque l'e-mail", async () => {
            const { id } = await getBob()
            const { status } = await alice('post', 'calendriers', {
                ...nouveau,
                personneId: id,
            })

            expect(status).toBe(400)
            expect(icloud.calendars.size).toBe(4)
        })

        it("ne partage pas le calendrier d'un autre", async () => {
            const calendrierId = await getId(alice, 'Perso')
            await link(bob, 'bob@icloud.test')

            expect(
                (await bob('get', `calendriers/${calendrierId}/partage`)).status
            ).toBe(404)
        })
    })
})
