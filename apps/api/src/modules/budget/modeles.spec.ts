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
import { user } from '../../database/schema'

interface Item {
    id: number
    [key: string]: unknown
}

describe('revenus, charges fixes, épargnes et pochettes', () => {
    let app: TestApp
    let alice: Api
    let bob: Api
    let typeId: number

    const add = async (path: string, body: object) =>
        (await alice<Item>('post', path, body)).body.id

    beforeAll(async () => {
        vi.useFakeTimers({
            toFake: ['Date'],
            now: new Date('2027-01-10T12:00:00Z'),
        })
        app = await createTestApp()
    })

    beforeEach(async () => {
        await db.delete(user)
        await createTestUser('Alice')
        await createTestUser('Bob')
        alice = await signInAs(app, 'Alice')
        bob = await signInAs(app, 'Bob')
        await alice('put', 'parametres', { monthStartDay: 25 })
        typeId = await add('types', { name: 'Maison', color: '#df8909' })
    })

    afterAll(async () => {
        vi.useRealTimers()
        await app.close()
        await db.$client.end()
    })

    const cases = () => [
        {
            path: 'revenus',
            body: { name: 'Salaire', amount: 200000, day: 28 },
            change: { amount: 210000 },
            extra: {},
        },
        {
            path: 'charges-fixes',
            body: { name: 'Loyer', amount: 80000, typeId, day: 5, month: null },
            change: { amount: 85000 },
            extra: { date: '2027-01-05', status: 'passee' },
        },
        {
            path: 'epargnes',
            body: { name: 'Vacances', goal: 150000, amount: 20000, day: 15 },
            change: { goal: null },
            extra: { saved: 0 },
        },
        {
            path: 'pochettes',
            body: { name: 'Bricolage', amount: 20000, typeId },
            change: { amount: 25000 },
            extra: {},
        },
    ]

    it.each([0, 1, 2, 3])(
        'ajoute, modifie, liste et supprime (%i)',
        async (index) => {
            const { path, body, change, extra } = cases()[index]
            const created = await alice<Item>('post', path, body)
            expect(created.status).toBe(201)

            const { id } = created.body
            expect((await alice('get', path)).body).toEqual([
                { id, ...body, ...extra },
            ])

            const updated = { ...body, ...change }
            expect((await alice('put', `${path}/${id}`, updated)).status).toBe(
                200
            )
            expect((await alice('get', path)).body).toEqual([
                { id, ...updated, ...extra },
            ])

            expect((await alice('delete', `${path}/${id}`)).status).toBe(200)
            expect((await alice('get', path)).body).toEqual([])
        }
    )

    it.each([0, 1, 2, 3])(
        "cache les éléments de l'autre personne (%i)",
        async (index) => {
            const { path, body } = cases()[index]
            const id = await add(path, body)
            const bobType = (
                await bob<Item>('post', 'types', {
                    name: 'Bob',
                    color: '#111111',
                })
            ).body.id
            const bobBody =
                'typeId' in body ? { ...body, typeId: bobType } : body

            expect((await bob('get', path)).body).toEqual([])
            expect((await bob('put', `${path}/${id}`, bobBody)).status).toBe(
                404
            )
            expect((await bob('delete', `${path}/${id}`)).status).toBe(404)
            expect((await alice('get', path)).body).toHaveLength(1)
        }
    )

    it.each([1, 3])(
        "refuse le type d'une autre personne (%i)",
        async (index) => {
            const { path, body } = cases()[index]
            expect((await bob('post', path, body)).status).toBe(404)

            const id = await add(path, body)
            const bobType = (
                await bob<Item>('post', 'types', {
                    name: 'Bob',
                    color: '#111111',
                })
            ).body.id
            expect(
                (
                    await alice('put', `${path}/${id}`, {
                        ...body,
                        typeId: bobType,
                    })
                ).status
            ).toBe(404)
        }
    )

    it.each([0, -100, 12.5, '100', null, 3_000_000_000])(
        'refuse le montant %s',
        async (amount) => {
            for (const { path, body } of cases()) {
                expect(
                    (await alice('post', path, { ...body, amount })).status
                ).toBe(400)
            }
        }
    )

    it.each([
        [5, null, '2027-01-05', 'passee'],
        [10, null, '2027-01-10', 'passee'],
        [20, null, '2027-01-20', 'a-venir'],
        [5, 6, '2027-06-05', 'a-venir'],
        [5, 1, '2027-01-05', 'passee'],
    ])(
        'affiche la date et le statut (jour %i, mois %s)',
        async (day, month, date, status) => {
            await add('charges-fixes', {
                name: 'Charge',
                amount: 1000,
                typeId,
                day,
                month,
            })

            expect((await alice('get', 'charges-fixes')).body).toMatchObject([
                { date, status },
            ])
        }
    )

    it('garde une charge annuelle à venir si le début du mois change', async () => {
        await alice('put', 'parametres', { monthStartDay: 1 })
        await add('charges-fixes', {
            name: 'Assurance',
            amount: 1000,
            typeId,
            day: 28,
            month: 6,
        })
        await alice('put', 'parametres', { monthStartDay: 25 })

        expect((await alice('get', 'charges-fixes')).body).toMatchObject([
            { date: '2027-06-28', status: 'a-venir' },
        ])
    })

    it('refuse deux pochettes sur un même type', async () => {
        await add('pochettes', { name: 'Une', amount: 1000, typeId })
        const duplicate = await alice('post', 'pochettes', {
            name: 'Deux',
            amount: 1000,
            typeId,
        })

        expect(duplicate.status).toBe(409)
        expect(duplicate.body).toMatchObject({
            message: 'Ce type a déjà une pochette',
        })
    })

    it('refuse de supprimer un type utilisé', async () => {
        await add('pochettes', { name: 'Une', amount: 1000, typeId })
        const response = await alice('delete', `types/${typeId}`)

        expect(response.status).toBe(409)
        expect(response.body).toMatchObject({ message: 'Ce type est utilisé' })
    })
})
