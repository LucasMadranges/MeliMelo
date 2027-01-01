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
import { articles, ingredients, plats, user } from '../../database/schema'

interface Item {
    id: number
}

const lait = { name: 'Lait', quantity: 1, unit: 'l', rayon: 'frais' }

describe('Courses', () => {
    let app: TestApp
    let alice: Api
    let bob: Api
    let recettes: Api

    const getList = async (api = alice) => (await api('get', '')).body

    const add = async (change: object = {}) => {
        const { status, body } = await alice<Item>('post', '', {
            ...lait,
            ...change,
        })
        expect(status).toBe(201)

        return body.id
    }

    const getKnown = async () => (await alice('get', 'ingredients')).body

    beforeAll(async () => {
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date('2027-01-12T12:00:00Z'))
        app = await createTestApp()
    })

    const clean = async () => {
        await db.delete(user)
        await db.delete(articles)
        await db.delete(plats)
        await db.delete(ingredients)
    }

    beforeEach(async () => {
        await clean()
        await createTestUser('Alice')
        await createTestUser('Bob')
        alice = await signInAs(app, 'Alice', 'courses')
        bob = await signInAs(app, 'Bob', 'courses')
        recettes = await signInAs(app, 'Alice', 'recettes')
    })

    afterAll(async () => {
        await clean()
        vi.useRealTimers()
        await app.close()
    })

    it.each(['', '/ingredients', '/repas', '/plats?repas=1'])(
        'demande une connexion pour courses%s',
        async (path) => {
            const { status } = await request(app.getHttpServer()).get(
                `/api/courses${path}`
            )

            expect(status).toBe(401)
        }
    )

    describe('Articles', () => {
        it('partage la liste, triée par nom', async () => {
            const id = await add()
            await add({ name: 'Ail', quantity: null, unit: 'piece' })

            expect(await getList(bob)).toMatchObject([
                { name: 'Ail', quantity: null },
                { ...lait, id, checked: false },
            ])
        })

        it('additionne un article déjà dans la liste', async () => {
            const id = await add()

            expect(await add({ name: 'lait', quantity: 50, unit: 'cl' })).toBe(
                id
            )
            await add({ quantity: 2, unit: 'piece' })

            expect(await getList()).toMatchObject([
                { id, quantity: 1.5, unit: 'l' },
                { quantity: 2, unit: 'piece' },
            ])
        })

        it('n’ajoute rien à un article déjà dans le panier', async () => {
            const id = await add()
            await alice('put', `${id}/coche`, { checked: true })
            await add()

            expect(await getList()).toMatchObject([
                { id, quantity: 1, checked: true },
                { quantity: 1, checked: false },
            ])
        })

        it('modifie et coche, à deux', async () => {
            const id = await add()
            const change = {
                name: 'Lait entier',
                quantity: null,
                unit: 'piece',
                rayon: 'boissons',
            }

            expect((await bob('put', `${id}`, change)).status).toBe(200)
            expect(
                (await bob('put', `${id}/coche`, { checked: true })).status
            ).toBe(200)
            expect(await getList()).toEqual([{ id, ...change, checked: true }])
        })

        it('vide le panier et garde le reste', async () => {
            const id = await add()
            await add({ name: 'Pain' })
            await alice('put', `${id}/coche`, { checked: true })

            expect((await bob('delete', 'panier')).status).toBe(200)
            expect(await getList()).toMatchObject([{ name: 'Pain' }])
        })

        it('supprime un article', async () => {
            const id = await add()

            expect((await bob('delete', `${id}`)).status).toBe(200)
            expect(await getList()).toEqual([])
            expect((await bob('delete', `${id}`)).status).toBe(404)
            expect((await bob('put', `${id}`, lait)).status).toBe(404)
            expect(
                (await bob('put', `${id}/coche`, { checked: true })).status
            ).toBe(404)
        })

        it.each([
            { name: ' ' },
            { quantity: 0 },
            { unit: 'tonne' },
            { rayon: 'garage' },
        ])('refuse %j', async (change) => {
            expect(
                (await alice('post', '', { ...lait, ...change })).status
            ).toBe(400)
            expect(await getList()).toEqual([])
        })
    })

    describe('Rayons', () => {
        it('retient le rayon, même une fois l’article acheté', async () => {
            const id = await add()
            await alice('delete', `${id}`)

            expect(await getKnown()).toMatchObject([
                { name: 'Lait', rayon: 'frais' },
            ])

            await add({ rayon: 'boissons' })
            expect(await getKnown()).toMatchObject([
                { name: 'Lait', rayon: 'boissons' },
            ])
        })
    })

    describe('Plats prévus', () => {
        const addPlat = async (name: string, items: object[]) => {
            const { body } = await recettes<Item>('post', 'plats', {
                name,
                category: 'plat',
                servings: 4,
                ingredients: items,
                etapes: [],
            })

            return body.id
        }

        const plan = async (platId: number, date: string, servings = 4) => {
            const { body } = await recettes<Item>('put', 'repas', {
                date,
                moment: 'midi',
                platId,
                servings,
            })

            return body.id
        }

        const tomates = { name: 'Tomates', quantity: 500, unit: 'g' }

        it('propose les repas à partir d’aujourd’hui', async () => {
            const platId = await addPlat('Salade', [])
            await plan(platId, '2027-01-11')
            const today = await plan(platId, '2027-01-12', 2)
            const later = await plan(platId, '2027-02-01')

            expect((await bob('get', 'repas')).body).toEqual([
                {
                    id: today,
                    date: '2027-01-12',
                    moment: 'midi',
                    servings: 2,
                    name: 'Salade',
                    photoId: null,
                    added: false,
                },
                expect.objectContaining({ id: later }),
            ])
        })

        it('additionne les ingrédients selon le nombre de personnes', async () => {
            const salade = await plan(
                await addPlat('Salade', [
                    tomates,
                    { name: 'Feta', quantity: 200, unit: 'g' },
                ]),
                '2027-01-12',
                2
            )
            const sauce = await plan(
                await addPlat('Sauce', [
                    { name: 'tomates', quantity: 1, unit: 'kg' },
                ]),
                '2027-01-13'
            )

            expect(
                (await alice('get', `plats?repas=${salade},${sauce}`)).body
            ).toEqual([
                {
                    name: 'Tomates',
                    quantity: 1.25,
                    unit: 'kg',
                    isMissing: true,
                    stock: [],
                },
                {
                    name: 'Feta',
                    quantity: 100,
                    unit: 'g',
                    isMissing: true,
                    stock: [],
                },
            ])
        })

        it('ajoute ce qui manque et signale le repas', async () => {
            const platId = await addPlat('Salade', [
                tomates,
                { name: 'Sel', quantity: null, unit: 'pincee' },
            ])
            const id = await plan(platId, '2027-01-12')
            await add({ ...tomates, rayon: 'fruits-legumes' })

            expect(
                (
                    await alice('post', 'plats', {
                        repas: [id],
                        articles: [
                            tomates,
                            { name: 'Sel', quantity: null, unit: 'pincee' },
                        ],
                    })
                ).status
            ).toBe(201)
            expect(await getList()).toMatchObject([
                { name: 'Sel', quantity: null, rayon: 'autre' },
                { name: 'Tomates', quantity: 1, unit: 'kg' },
            ])
            expect((await alice('get', 'repas')).body).toMatchObject([
                { id, added: true },
            ])

            // Un autre plat sur le même repas est à acheter
            await plan(platId, '2027-01-12', 6)
            expect((await alice('get', 'repas')).body).toMatchObject([
                { added: true },
            ])
            await plan(await addPlat('Soupe', []), '2027-01-12')
            expect((await alice('get', 'repas')).body).toMatchObject([
                { added: false },
            ])
        })

        it('garde un article de la liste quand son plat est supprimé', async () => {
            const platId = await addPlat('Salade', [tomates])
            const id = await plan(platId, '2027-01-12')
            await alice('post', 'plats', { repas: [id], articles: [tomates] })

            expect((await recettes('delete', `plats/${platId}`)).status).toBe(
                200
            )
            expect(await getList()).toMatchObject([{ name: 'Tomates' }])

            // Sans rayon choisi, il est oublié une fois acheté
            const [{ id: article }] = (await getList()) as Item[]
            await alice('delete', `${article}`)
            expect(await getKnown()).toEqual([])
        })

        it.each(['plats', 'plats?repas=', 'plats?repas=a', 'plats?repas=1,,2'])(
            'refuse %s',
            async (path) => {
                expect((await alice('get', path)).status).toBe(400)
            }
        )
    })
})
