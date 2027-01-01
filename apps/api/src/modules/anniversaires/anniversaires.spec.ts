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
import { personnes, user } from '../../database/schema'

interface Item {
    id: number
}

const papa = {
    name: 'Papa',
    day: 15,
    month: 1,
    year: 1966,
    groupe: 'famille',
    userId: null as string | null,
    notes: null,
    photoId: null,
}

describe('Anniversaires', () => {
    let app: TestApp
    let alice: Api
    let bob: Api
    let aliceId: string
    let bobId: string

    const add = async (change: object = {}) => {
        const { status, body } = await alice<Item>('post', '', {
            ...papa,
            ...change,
        })
        expect(status).toBe(201)

        return body.id
    }

    const addIdee = async (api: Api, personneId: number, text: string) => {
        const { status, body } = await api<Item>(
            'post',
            `${personneId}/idees`,
            { text, details: '' }
        )
        expect(status).toBe(201)

        return body.id
    }

    const getIdees = async (api: Api, personneId: number) =>
        (await api('get', `${personneId}/idees`)).body

    const buy = async (api: Api, id: number, bought = true) =>
        (await api('put', `idees/${id}/achat`, { bought })).status

    const setToday = (date: string) =>
        vi.setSystemTime(new Date(`${date}T12:00:00Z`))

    beforeAll(async () => {
        vi.useFakeTimers({ toFake: ['Date'] })
        setToday('2027-01-12')
        app = await createTestApp()
    })

    beforeEach(async () => {
        setToday('2027-01-12')
        await db.delete(user)
        await db.delete(personnes)
        await createTestUser('Alice')
        await createTestUser('Bob')
        alice = await signInAs(app, 'Alice', 'anniversaires')
        bob = await signInAs(app, 'Bob', 'anniversaires')
        const users = await db.select().from(user)
        aliceId = users.find(({ firstName }) => firstName === 'Alice')!.id
        bobId = users.find(({ firstName }) => firstName === 'Bob')!.id
    })

    afterAll(async () => {
        await db.delete(user)
        await db.delete(personnes)
        vi.useRealTimers()
        await app.close()
    })

    it.each(['', '/comptes', '/1/idees'])(
        'demande une connexion pour anniversaires%s',
        async (path) => {
            const { status } = await request(app.getHttpServer()).get(
                `/api/anniversaires${path}`
            )

            expect(status).toBe(401)
        }
    )

    describe('Personnes', () => {
        it('partage la liste, le prochain anniversaire en premier', async () => {
            await add({ name: 'Nina', day: 11, year: null })
            const id = await add()
            await add({ name: 'Léa', day: 12 })

            expect((await bob('get', '')).body).toMatchObject([
                { name: 'Léa', next: '2027-01-12' },
                { ...papa, id, next: '2027-01-15' },
                { name: 'Nina', year: null, next: '2028-01-11' },
            ])
        })

        it('modifie et supprime, à deux', async () => {
            const id = await add()
            const change = { ...papa, name: 'Mamie', groupe: 'amis' }

            expect((await bob('put', `${id}`, change)).status).toBe(200)
            expect((await alice('get', '')).body).toMatchObject([change])
            expect((await bob('delete', `${id}`)).status).toBe(200)
            expect((await alice('get', '')).body).toEqual([])
            expect((await bob('delete', `${id}`)).status).toBe(404)
            expect((await bob('put', `${id}`, change)).status).toBe(404)
        })

        it.each([
            { name: '' },
            { day: 31, month: 4 },
            { day: 29, month: 2, year: 1995 },
            { day: 13, month: 1, year: 2027 },
            { month: 13 },
            { year: 1800 },
            { groupe: 'voisins' },
        ])('refuse %j', async (change) => {
            expect(
                (await alice('post', '', { ...papa, ...change })).status
            ).toBe(400)
        })

        it('refuse une photo ou un compte inconnu', async () => {
            for (const change of [{ photoId: 999_999 }, { userId: 'x' }]) {
                expect(
                    (await alice('post', '', { ...papa, ...change })).status
                ).toBe(409)
            }
        })

        it('donne les prénoms des comptes, sans leur e-mail', async () => {
            expect((await bob('get', 'comptes')).body).toEqual([
                { id: aliceId, firstName: 'Alice' },
                { id: bobId, firstName: 'Bob' },
            ])
        })

        it("n'associe un compte qu'à une seule fiche", async () => {
            await add({ userId: bobId })

            expect(
                (await alice('post', '', { ...papa, userId: bobId })).status
            ).toBe(409)
        })

        it('garde la fiche et les idées quand le compte est supprimé', async () => {
            const id = await add({ userId: bobId })
            await addIdee(bob, id, 'Casque')
            await db.delete(user).where(eq(user.id, bobId))

            expect((await alice('get', '')).body).toMatchObject([
                { id, userId: null },
            ])
            expect(await getIdees(alice, id)).toMatchObject([
                { text: 'Casque' },
            ])
        })
    })

    describe('Idées cadeaux', () => {
        it('montre tout pour une personne sans compte', async () => {
            const id = await add()
            await addIdee(alice, id, 'Livre')
            await addIdee(bob, id, 'Montre')

            expect(await getIdees(bob, id)).toEqual([
                expect.objectContaining({
                    text: 'Livre',
                    details: null,
                    isWish: false,
                    boughtFor: null,
                    isOffered: false,
                }),
                expect.objectContaining({ text: 'Montre' }),
            ])
        })

        it('cache à la personne les idées des autres', async () => {
            const id = await add({ name: 'Bob', userId: bobId })
            const secret = await addIdee(alice, id, 'Poterie')
            await addIdee(bob, id, 'Casque')

            expect(await getIdees(bob, id)).toMatchObject([{ text: 'Casque' }])
            expect(await getIdees(alice, id)).toMatchObject([
                { text: 'Poterie', isWish: false },
                { text: 'Casque', isWish: true },
            ])

            const change = { text: 'x', details: null }
            expect((await bob('put', `idees/${secret}`, change)).status).toBe(
                404
            )
            expect((await bob('delete', `idees/${secret}`)).status).toBe(404)
            expect(await buy(bob, secret)).toBe(404)
        })

        it('ne dit pas à la personne que son envie est achetée', async () => {
            const id = await add({ name: 'Bob', userId: bobId })
            const wish = await addIdee(bob, id, 'Casque')

            expect(await buy(bob, wish)).toBe(403)
            expect(await buy(alice, wish)).toBe(200)
            expect(await getIdees(alice, id)).toMatchObject([
                { boughtFor: 2027, isOffered: false },
            ])
            expect(await getIdees(bob, id)).toMatchObject([
                { boughtFor: null, isOffered: false },
            ])

            // Une fois offert, ce n'est plus un secret
            setToday('2027-01-16')
            expect(await getIdees(bob, id)).toMatchObject([
                { boughtFor: 2027, isOffered: true },
            ])
        })

        it('garde pour les autres une envie achetée puis supprimée', async () => {
            const id = await add({ name: 'Bob', userId: bobId })
            const wish = await addIdee(bob, id, 'Casque')
            await buy(alice, wish)

            expect((await bob('delete', `idees/${wish}`)).status).toBe(200)
            expect(await getIdees(bob, id)).toEqual([])
            expect(await getIdees(alice, id)).toMatchObject([
                { text: 'Casque', boughtFor: 2027 },
            ])
        })

        it('empêche de dissocier ou supprimer sa propre fiche', async () => {
            const id = await add({ name: 'Bob', userId: bobId })
            const own = { ...papa, name: 'Bobby', userId: bobId }

            expect(
                (await bob('put', `${id}`, { ...own, userId: null })).status
            ).toBe(403)
            expect((await bob('delete', `${id}`)).status).toBe(403)
            expect((await bob('put', `${id}`, own)).status).toBe(200)
            expect(
                (await alice('put', `${id}`, { ...own, userId: null })).status
            ).toBe(200)
        })

        it('passe un achat dans les cadeaux offerts après la date', async () => {
            const id = await add()
            const idee = await addIdee(alice, id, 'Livre')
            await buy(alice, idee)

            setToday('2027-01-15')
            expect(await getIdees(alice, id)).toMatchObject([
                { boughtFor: 2027, isOffered: false },
            ])
            setToday('2027-01-16')
            expect(await getIdees(alice, id)).toMatchObject([
                { boughtFor: 2027, isOffered: true },
            ])

            const next = await addIdee(alice, id, 'Montre')
            await buy(alice, next)
            await buy(alice, idee, false)
            expect(await getIdees(alice, id)).toMatchObject([
                { boughtFor: null },
                { boughtFor: 2028, isOffered: false },
            ])
        })

        it('modifie, supprime et refuse une idée vide', async () => {
            const id = await add()
            const idee = await addIdee(alice, id, 'Livre')
            const change = { text: 'BD', details: 'Tome 3' }

            expect((await bob('put', `idees/${idee}`, change)).status).toBe(200)
            expect(await getIdees(alice, id)).toMatchObject([change])
            expect(
                (await bob('put', `idees/${idee}`, { text: ' ' })).status
            ).toBe(400)
            expect((await bob('delete', `idees/${idee}`)).status).toBe(200)
            expect(await getIdees(alice, id)).toEqual([])
            expect((await bob('get', '999999/idees')).status).toBe(404)
            expect((await bob('post', '999999/idees', change)).status).toBe(404)
        })
    })
})
