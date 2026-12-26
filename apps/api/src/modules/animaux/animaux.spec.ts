import { eq } from 'drizzle-orm'
import request from 'supertest'
import {
    afterAll,
    beforeAll,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest'
import {
    type Api,
    createTestApp,
    createTestUser,
    signInAs,
    type TestApp,
} from '../../../test/app'
import { db } from '../../database/database'
import { chats, photos, user } from '../../database/schema'
import { StorageService } from '../storage/storage.service'

interface Item {
    id: number
}

const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])

const moka = {
    name: 'Moka',
    birthDate: '2026-03-10',
    sex: 'femelle',
    sterilized: true,
    breed: 'Européen',
    idealWeight: 4500,
    chip: null,
    vet: null,
    photoId: null,
}

const antipuces = {
    kind: 'antipuces',
    name: 'Antipuces',
    date: '2027-01-09',
    repeatMonths: 1,
}

const controle = {
    reason: 'Contrôle des dents',
    date: '2027-01-26',
    time: '14:30',
    vet: 'Clinique des Tilleuls',
    address: '12 rue des Tilleuls',
    notes: null,
}

const patee = {
    kind: 'patee',
    name: 'Pâtée au saumon',
    details: 'Sachets de 85 g',
    quantity: '1 / jour',
    status: 'actuel',
    photoId: null,
}

describe('animaux', () => {
    let app: TestApp
    let alice: Api
    let bob: Api
    let photosApi: Api
    let cookie: string[]
    let chat: string

    const add = async (path: string, body: object, api = alice) => {
        const response = await api<Item>('post', path, body)
        expect(response.status).toBe(201)

        return response.body.id
    }

    const upload = (data: Buffer) =>
        request(app.getHttpServer())
            .post('/api/photos')
            .set('Cookie', cookie)
            .attach('photo', data, 'photo.jpg')

    const addPhoto = async () => {
        const response = await upload(jpeg)
        expect(response.status).toBe(201)

        return (response.body as Item).id
    }

    // Une photo récente est gardée : son formulaire est peut-être encore ouvert
    const makeOld = (id: number) =>
        db
            .update(photos)
            .set({ createdAt: new Date('2020-01-01') })
            .where(eq(photos.id, id))

    beforeAll(async () => {
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date('2027-01-12T12:00:00Z'))
        app = await createTestApp()
    })

    beforeEach(async () => {
        await db.delete(user)
        await db.delete(chats)
        await db.delete(photos)
        await createTestUser('Alice')
        await createTestUser('Bob')
        alice = await signInAs(app, 'Alice', 'animaux')
        bob = await signInAs(app, 'Bob', 'animaux')
        photosApi = await signInAs(app, 'Alice', 'photos')
        const signIn = await request(app.getHttpServer())
            .post('/api/auth/sign-in/email')
            .set('Origin', 'http://localhost:3000')
            .send({ email: 'alice@test.fr', password: 'motdepasse-test' })
        cookie = signIn.get('Set-Cookie') ?? []
        chat = `chats/${await add('chats', moka)}`
    })

    afterAll(async () => {
        vi.useRealTimers()
        await app.close()
        await db.$client.end()
    })

    it('demande une connexion', async () => {
        for (const path of [
            'animaux/chats',
            `animaux/${chat}/pesees`,
            'photos/1',
        ]) {
            const response = await request(app.getHttpServer()).get(
                `/api/${path}`
            )
            expect(response.status).toBe(401)
        }
    })

    it('partage les chats entre les comptes', async () => {
        const updated = { ...moka, name: 'Moka junior', vet: '  ' }
        expect((await bob('put', chat, updated)).status).toBe(200)

        expect((await alice('get', 'chats')).body).toMatchObject([
            { ...updated, vet: null },
        ])

        await db.delete(user).where(eq(user.email, 'bob@test.fr'))
        expect((await alice('get', 'chats')).body).toHaveLength(1)
    })

    it.each([
        ['chats', { ...moka, name: ' ' }],
        ['chats', { ...moka, birthDate: '2027-01-13' }],
        ['chats', { ...moka, sex: 'autre' }],
        ['chats', { ...moka, sterilized: 'oui' }],
        ['chats', { ...moka, idealWeight: 0 }],
        ['pesees', { date: '2027-01-13', weight: 4300 }],
        ['pesees', { date: '2027-01-10', weight: 0 }],
        ['pesees', { date: '2027-01-10', weight: 4300.5 }],
        ['soins', { ...antipuces, kind: 'bain' }],
        ['soins', { ...antipuces, repeatMonths: 5 }],
        ['rendez-vous', { ...controle, time: '25:00' }],
        ['rendez-vous', { ...controle, date: '2027-02-30' }],
        ['produits', { ...patee, status: 'fini' }],
        ['produits', { ...patee, details: 'a'.repeat(200) }],
    ])('refuse dans %s : %o', async (path, body) => {
        const url = path === 'chats' ? path : `${chat}/${path}`

        expect((await alice('post', url, body)).status).toBe(400)
    })

    it.each([
        ['pesees', { date: '2027-01-10', weight: 4300 }, { weight: 4400 }],
        ['soins', antipuces, { name: 'Collier' }],
        ['rendez-vous', controle, { address: null, notes: 'Carnet' }],
        ['produits', patee, { status: 'a-eviter' }],
    ])(
        'ajoute, modifie, liste et supprime : %s',
        async (path, item, change) => {
            const id = await add(`${chat}/${path}`, item)
            const url = `${chat}/${path}/${id}`
            const updated = { ...item, ...change }

            expect((await bob('put', url, updated)).status).toBe(200)
            expect((await alice('get', `${chat}/${path}`)).body).toMatchObject([
                { id, ...updated },
            ])

            // Pas accessible en passant par un autre chat
            const other = `chats/${await add('chats', moka)}`
            const wrong = `${other}/${path}/${id}`
            expect((await alice('get', `${other}/${path}`)).body).toEqual([])
            expect((await alice('put', wrong, updated)).status).toBe(404)
            expect((await alice('delete', wrong)).status).toBe(404)

            expect((await alice('delete', url)).status).toBe(200)
            expect((await alice('get', `${chat}/${path}`)).body).toEqual([])
            expect(
                (await alice('post', `chats/999999/${path}`, item)).status
            ).toBe(404)
        }
    )

    it('refuse deux pesées le même jour', async () => {
        const pesee = { date: '2027-01-10', weight: 4300 }
        await add(`${chat}/pesees`, pesee)
        const duplicate = await alice('post', `${chat}/pesees`, pesee)

        expect(duplicate.status).toBe(409)
        expect(duplicate.body).toMatchObject({
            message: 'Il y a déjà une pesée à cette date',
        })
    })

    it('prévoit le soin suivant quand il est fait, une seule fois', async () => {
        const id = await add(`${chat}/soins`, antipuces)
        const url = `${chat}/soins/${id}/fait`
        const responses = await Promise.all([
            alice('post', url, { date: '2027-01-12' }),
            bob('post', url, { date: '2027-01-12' }),
        ])

        expect(responses.map(({ status }) => status).sort()).toEqual([201, 404])
        expect((await alice('get', `${chat}/soins`)).body).toMatchObject([
            { id, date: '2027-01-12', done: true },
            { date: '2027-02-12', done: false, repeatMonths: 1 },
        ])
    })

    it.each([
        ['2026-12-31', 6, '2027-06-30'],
        ['2026-11-30', 3, '2027-02-28'],
        ['2027-01-12', 12, '2028-01-12'],
    ])(
        'fait le %s, à refaire dans %i mois : %s',
        async (date, repeatMonths, next) => {
            const id = await add(`${chat}/soins`, {
                ...antipuces,
                repeatMonths,
            })
            await alice('post', `${chat}/soins/${id}/fait`, { date })

            expect((await alice('get', `${chat}/soins`)).body).toMatchObject([
                { date },
                { date: next },
            ])
        }
    )

    it('ne prévoit rien après un soin unique', async () => {
        const id = await add(`${chat}/soins`, {
            ...antipuces,
            repeatMonths: null,
        })
        await alice('post', `${chat}/soins/${id}/fait`, { date: '2027-01-12' })

        expect((await alice('get', `${chat}/soins`)).body).toHaveLength(1)
    })

    it('enregistre et renvoie une photo', async () => {
        const id = await addPhoto()
        const response = await request(app.getHttpServer())
            .get(`/api/photos/${id}`)
            .set('Cookie', cookie)

        expect(response.headers['content-type']).toBe('image/jpeg')
        expect(response.headers['cache-control']).toContain('private')
        expect(response.body).toEqual(jpeg)
        expect((await photosApi('get', '999999')).status).toBe(404)
    })

    it("refuse un fichier qui n'est pas une photo, ou trop lourd", async () => {
        expect((await upload(Buffer.from('<svg></svg>'))).status).toBe(400)
        expect((await photosApi('post', '', {})).status).toBe(400)
        expect(
            (await upload(Buffer.concat([jpeg, Buffer.alloc(2_100_000)])))
                .status
        ).toBe(413)
        expect(
            (await alice('put', chat, { ...moka, photoId: 999999 })).status
        ).toBe(409)
    })

    it('répond 404 si le fichier de la photo a disparu', async () => {
        const id = await addPhoto()
        const [{ key }] = await db.select().from(photos)
        await app.get(StorageService).remove(key)

        expect((await photosApi('get', String(id))).status).toBe(404)
    })

    it("n'enregistre rien si le stockage ne répond pas", async () => {
        const storage = app.get(StorageService)
        vi.spyOn(storage, 'save').mockRejectedValueOnce(new Error('arrêté'))

        const response = await upload(jpeg)
        expect(response.status).toBe(502)
        expect(await db.$count(photos)).toBe(0)
    })

    it('enregistre la fiche même si une photo ne peut pas être effacée', async () => {
        const storage = app.get(StorageService)
        vi.spyOn(storage, 'remove').mockRejectedValueOnce(new Error('arrêté'))
        await makeOld(await addPhoto())

        expect((await alice('put', chat, moka)).status).toBe(200)
    })

    it('supprime les photos qui ne servent plus', async () => {
        const [first, second, product, recent] = [
            await addPhoto(),
            await addPhoto(),
            await addPhoto(),
            await addPhoto(),
        ]
        await alice('put', chat, { ...moka, photoId: first })
        await add(`${chat}/produits`, { ...patee, photoId: product })
        await Promise.all([first, second, product].map(makeOld))

        const storage = app.get(StorageService)
        const [{ key: unusedKey }] = await db
            .select({ key: photos.key })
            .from(photos)
            .where(eq(photos.id, second))
        const ids = async () =>
            (await db.select({ id: photos.id }).from(photos))
                .map(({ id }) => id)
                .sort((a, b) => a - b)

        await alice('put', chat, { ...moka, photoId: first })
        expect(await ids()).toEqual([first, product, recent])
        expect(await storage.get(unusedKey)).toBeNull()

        await alice('delete', chat)
        expect(await ids()).toEqual([recent])
    })
})
