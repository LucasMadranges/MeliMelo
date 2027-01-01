import { eq } from 'drizzle-orm'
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
import { cartes, user } from '../../database/schema'

interface Item {
    id: number
}

const carte = {
    name: 'Supermarché',
    code: '2012345678903',
    format: 'EAN13',
    color: 'lagon',
    ownerId: null as string | null,
    notes: null as string | null,
}

describe('Fidélité', () => {
    let app: TestApp
    let alice: Api
    let bob: Api
    let aliceId: string

    const add = async (change: object = {}) => {
        const { status, body } = await alice<Item>('post', '', {
            ...carte,
            ...change,
        })
        expect(status).toBe(201)

        return body.id
    }

    const getCartes = async (api: Api) => (await api('get', '')).body

    beforeAll(async () => {
        app = await createTestApp()
    })

    beforeEach(async () => {
        await db.delete(user)
        await db.delete(cartes)
        await createTestUser('Alice')
        await createTestUser('Bob')
        alice = await signInAs(app, 'Alice', 'fidelite')
        bob = await signInAs(app, 'Bob', 'fidelite')
        const [found] = await db
            .select()
            .from(user)
            .where(eq(user.firstName, 'Alice'))
        aliceId = found.id
    })

    afterAll(async () => {
        await db.delete(user)
        await db.delete(cartes)
        await app.close()
    })

    it('demande une connexion', async () => {
        const { status } = await request(app.getHttpServer()).get(
            '/api/fidelite'
        )

        expect(status).toBe(401)
    })

    it('partage les cartes, par ordre alphabétique', async () => {
        await add()
        await add({ name: 'épicerie', ownerId: aliceId, notes: ' Le mardi ' })
        await add({ name: 'Zoo' })

        expect(await getCartes(bob)).toEqual([
            {
                id: expect.any(Number) as number,
                name: 'épicerie',
                code: '2012345678903',
                format: 'EAN13',
                color: 'lagon',
                ownerId: aliceId,
                owner: 'Alice',
                notes: 'Le mardi',
                favorite: false,
            },
            expect.objectContaining({ name: 'Supermarché', owner: null }),
            expect.objectContaining({ name: 'Zoo' }),
        ])
    })

    it('garde le contenu du code au caractère près', async () => {
        const code = ' FID/é 01\n'
        await add({ code, format: 'QRCode' })

        expect(await getCartes(alice)).toMatchObject([{ code }])
    })

    it('modifie et supprime, à deux, sans perdre le favori', async () => {
        const id = await add()
        const change = { ...carte, name: 'Cinéma', color: 'encre' }

        expect(
            (await alice('put', `${id}/favori`, { favorite: true })).status
        ).toBe(200)
        expect((await bob('put', `${id}`, change)).status).toBe(200)
        expect(await getCartes(alice)).toMatchObject([
            { ...change, favorite: true },
        ])
        expect((await bob('delete', `${id}`)).status).toBe(200)
        expect(await getCartes(alice)).toEqual([])
    })

    it('répond 404 pour une carte inconnue', async () => {
        const answers = [
            await bob('put', '999999', carte),
            await bob('put', '999999/favori', { favorite: true }),
            await bob('delete', '999999'),
        ]

        expect(answers.map(({ status }) => status)).toEqual([404, 404, 404])
    })

    it.each([
        { name: ' ' },
        { code: '' },
        { code: 'x'.repeat(3001) },
        { format: 'Inconnu' },
        { color: '#ff0000' },
        { notes: 'x'.repeat(1001) },
    ])('refuse %j', async (change) => {
        expect((await alice('post', '', { ...carte, ...change })).status).toBe(
            400
        )
    })

    it('refuse un compte inconnu', async () => {
        expect(
            (await alice('post', '', { ...carte, ownerId: 'x' })).status
        ).toBe(409)
    })

    it('garde la carte quand le compte est supprimé', async () => {
        await add({ ownerId: aliceId })
        await db.delete(user).where(eq(user.id, aliceId))

        expect(await getCartes(bob)).toMatchObject([
            { ownerId: null, owner: null },
        ])
    })
})
