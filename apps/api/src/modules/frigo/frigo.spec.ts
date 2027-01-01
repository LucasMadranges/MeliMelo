import request from 'supertest'
import {
    afterAll,
    afterEach,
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
import {
    articles,
    codesBarres,
    ingredients,
    plats,
    stocks,
    user,
} from '../../database/schema'

interface Item {
    id: number
}

const lait = {
    name: 'Lait',
    quantity: 1,
    unit: 'l',
    place: 'frigo',
    expiresOn: null,
}

describe('Frigo', () => {
    let app: TestApp
    let alice: Api
    let bob: Api
    let courses: Api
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

    const addPlat = async (items: object[]) => {
        const { body } = await recettes<Item>('post', 'plats', {
            name: 'Salade',
            category: 'plat',
            servings: 4,
            ingredients: items,
            etapes: [],
        })

        return body.id
    }

    const clean = async () => {
        await db.delete(user)
        await db.delete(articles)
        await db.delete(stocks)
        await db.delete(codesBarres)
        await db.delete(plats)
        await db.delete(ingredients)
    }

    beforeAll(async () => {
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date('2027-01-12T12:00:00Z'))
        app = await createTestApp()
    })

    beforeEach(async () => {
        await clean()
        await createTestUser('Alice')
        await createTestUser('Bob')
        alice = await signInAs(app, 'Alice', 'frigo')
        bob = await signInAs(app, 'Bob', 'frigo')
        courses = await signInAs(app, 'Alice', 'courses')
        recettes = await signInAs(app, 'Alice', 'recettes')
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    afterAll(async () => {
        await clean()
        vi.useRealTimers()
        await app.close()
    })

    it.each(['', '/codes/3017620422003', '/utilise?plat=1&personnes=2'])(
        'demande une connexion pour frigo%s',
        async (path) => {
            const { status } = await request(app.getHttpServer()).get(
                `/api/frigo${path}`
            )

            expect(status).toBe(401)
        }
    )

    describe('Produits', () => {
        it('partage les produits, les dates les plus proches en premier', async () => {
            const id = await add()
            await add({ name: 'Ail' })
            await add({ name: 'Yaourts', expiresOn: '2027-01-14' })

            expect(await getList(bob)).toMatchObject([
                { name: 'Yaourts', expiresOn: '2027-01-14' },
                { name: 'Ail' },
                { ...lait, id },
            ])
        })

        it('additionne le même produit au même endroit', async () => {
            const id = await add()

            expect(await add({ name: 'lait', quantity: 500, unit: 'ml' })).toBe(
                id
            )
            await add({ place: 'placards' })
            await add({ expiresOn: '2027-01-20' })

            expect(await getList()).toMatchObject([
                { quantity: 1, expiresOn: '2027-01-20' },
                { id, quantity: 1.5, place: 'frigo' },
                { quantity: 1, place: 'placards' },
            ])
        })

        it('reste sans quantité quand on ne la connaît pas', async () => {
            await add({ quantity: null })
            await add()

            expect(await getList()).toMatchObject([{ quantity: null }])
        })

        it('modifie et supprime, à deux', async () => {
            const id = await add()
            const change = {
                name: 'Lait entier',
                quantity: 2,
                unit: 'piece',
                place: 'placards',
                expiresOn: '2027-02-01',
            }

            expect((await bob('put', `${id}`, change)).status).toBe(200)
            expect(await getList()).toEqual([{ id, ...change }])
            expect((await bob('delete', `${id}`)).status).toBe(200)
            expect(await getList()).toEqual([])
            expect((await bob('delete', `${id}`)).status).toBe(404)
            expect((await bob('put', `${id}`, change)).status).toBe(404)
        })

        it('retient l’endroit du produit', async () => {
            await alice('delete', `${await add()}`)

            expect((await courses('get', 'ingredients')).body).toEqual([
                { name: 'Lait', rayon: null, place: 'frigo' },
            ])
        })

        it.each([
            { name: '' },
            { quantity: 0 },
            { unit: 'tonne' },
            { place: 'cave' },
            { expiresOn: '2027-02-30' },
            { code: 'abc' },
        ])('refuse %j', async (change) => {
            expect(
                (await alice('post', '', { ...lait, ...change })).status
            ).toBe(400)
        })
    })

    describe('Codes-barres', () => {
        const code = '3017620422003'

        const mockProduct = (product: object | null, status = 200) =>
            vi
                .spyOn(globalThis, 'fetch')
                .mockImplementation(() =>
                    Promise.resolve(
                        Response.json(
                            product ? { status: 1, product } : { status: 0 },
                            { status }
                        )
                    )
                )

        it('cherche le produit sur Open Food Facts', async () => {
            const fetchProduct = mockProduct({
                product_name: 'Chickpeas',
                product_name_fr: 'Pois chiches',
                product_quantity: '1500',
                product_quantity_unit: 'g',
            })

            expect((await alice('get', `codes/${code}`)).body).toEqual({
                code,
                name: 'Pois chiches',
                quantity: 1.5,
                unit: 'kg',
            })
            expect(fetchProduct).toHaveBeenCalledWith(
                expect.stringContaining(code),
                expect.anything()
            )
        })

        it('ignore une quantité inutilisable', async () => {
            mockProduct({ product_name: ' Pain ', product_quantity: 'x' })

            expect((await alice('get', `codes/${code}`)).body).toEqual({
                code,
                name: 'Pain',
                quantity: null,
                unit: 'piece',
            })
        })

        it('retient le nom choisi, sans redemander', async () => {
            await add({
                name: 'Pâte à tartiner',
                quantity: 400,
                unit: 'g',
                code,
            })
            const fetchProduct = mockProduct({ product_name: 'Nutella' })
            const expected = {
                code,
                name: 'Pâte à tartiner',
                quantity: 400,
                unit: 'g',
            }

            expect((await bob('get', `codes/${code}`)).body).toEqual(expected)

            // Depuis Courses aussi, et la dernière correction gagne
            await courses('post', '', {
                name: 'Chocolat à tartiner',
                rayon: 'epicerie',
                quantity: 1,
                unit: 'piece',
                code,
            })
            expect((await bob('get', `codes/${code}`)).body).toMatchObject({
                name: 'Chocolat à tartiner',
            })
            expect(fetchProduct).not.toHaveBeenCalled()
        })

        it('signale un produit inconnu', async () => {
            mockProduct(null, 404)
            expect((await alice('get', `codes/${code}`)).status).toBe(404)

            mockProduct({ product_name: '' })
            expect((await alice('get', `codes/${code}`)).status).toBe(404)
        })

        it('prévient quand Open Food Facts ne répond pas', async () => {
            vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('coupé'))
            expect((await alice('get', `codes/${code}`)).status).toBe(503)

            mockProduct(null, 500)
            expect((await alice('get', `codes/${code}`)).status).toBe(503)
        })

        it.each(['abc', '123', '123456789012345'])(
            'refuse le code %s',
            async (wrong) => {
                expect((await alice('get', `codes/${wrong}`)).status).toBe(400)
            }
        )
    })

    describe('Courses', () => {
        it('décoche ce qu’on a déjà pour les plats prévus', async () => {
            const platId = await addPlat([
                { name: 'Pâtes', quantity: 400, unit: 'g' },
                { name: 'Pois chiches', quantity: 500, unit: 'g' },
                { name: 'Basilic', quantity: 1, unit: 'piece' },
                { name: 'Crème', quantity: 200, unit: 'ml' },
            ])
            const { body } = await recettes<Item>('put', 'repas', {
                date: '2027-01-13',
                moment: 'midi',
                platId,
                servings: 4,
            })
            await add({ name: 'pâtes', unit: 'kg', place: 'placards' })
            await add({ name: 'Pois chiches', quantity: 400, unit: 'g' })
            // Périmée : elle ne compte plus
            await add({ name: 'Crème', expiresOn: '2027-01-11' })

            expect(
                (await courses('get', `plats?repas=${body.id}`)).body
            ).toEqual([
                {
                    name: 'Pâtes',
                    quantity: 400,
                    unit: 'g',
                    isMissing: false,
                    stock: [{ quantity: 1, unit: 'kg', place: 'placards' }],
                },
                {
                    name: 'Pois chiches',
                    quantity: 100,
                    unit: 'g',
                    isMissing: true,
                    stock: [{ quantity: 400, unit: 'g', place: 'frigo' }],
                },
                {
                    name: 'Basilic',
                    quantity: 1,
                    unit: 'piece',
                    isMissing: true,
                    stock: [],
                },
                {
                    name: 'Crème',
                    quantity: 200,
                    unit: 'ml',
                    isMissing: true,
                    stock: [],
                },
            ])
        })

        it('range le panier, et laisse le reste de la liste', async () => {
            const addArticle = async (name: string, checked = true) => {
                const { body } = await courses<Item>('post', '', {
                    name,
                    rayon: 'epicerie',
                    quantity: 1,
                    unit: 'l',
                })
                await courses('put', `${body.id}/coche`, { checked })

                return body.id
            }
            const milk = await addArticle('Lait')
            const soap = await addArticle('Lessive')
            const late = await addArticle('Jus')
            const left = await addArticle('Pain', false)
            await add()

            const body = {
                articles: [
                    { id: milk, place: 'frigo' },
                    { id: soap, place: null },
                    { id: left, place: 'placards' },
                ],
            }
            expect((await courses('post', 'rangement', body)).status).toBe(201)
            // Envoyé deux fois : rien n'est compté en double
            await courses('post', 'rangement', body)

            expect(await getList()).toMatchObject([
                { name: 'Lait', quantity: 2, unit: 'l', place: 'frigo' },
            ])
            expect((await courses('get', '')).body).toMatchObject([
                { id: late },
                { id: left },
            ])
        })
    })

    describe('Cuisine', () => {
        it('propose puis retire ce qui a été utilisé', async () => {
            const platId = await addPlat([
                { name: 'Pâtes', quantity: 400, unit: 'g' },
                { name: 'Tomates', quantity: 6, unit: 'piece' },
                { name: 'Huile', quantity: 2, unit: 'cuillere-soupe' },
                { name: 'Sel', quantity: null, unit: 'pincee' },
            ])
            await add({ name: 'Pâtes', unit: 'kg' })
            await add({ name: 'Tomates', quantity: 2, unit: 'piece' })
            await add({ name: 'Huile', quantity: null })

            const { body } = await alice<object[]>(
                'get',
                `utilise?plat=${platId}&personnes=2`
            )
            expect(body).toEqual([
                {
                    name: 'Pâtes',
                    used: { quantity: 200, unit: 'g' },
                    left: { quantity: 800, unit: 'g' },
                },
                {
                    name: 'Tomates',
                    used: { quantity: 2, unit: 'piece' },
                    left: null,
                },
            ])

            expect(
                (
                    await bob('post', 'utilise', {
                        items: [
                            { name: 'Pâtes', quantity: 200, unit: 'g' },
                            { name: 'tomates', quantity: 2, unit: 'piece' },
                        ],
                    })
                ).status
            ).toBe(201)
            expect(await getList()).toMatchObject([
                { name: 'Huile', quantity: null },
                { name: 'Pâtes', quantity: 800, unit: 'g' },
            ])
        })

        it('commence par le produit qui périme le premier', async () => {
            await add({ expiresOn: '2027-01-20' })
            await add({ expiresOn: '2027-01-14' })

            await alice('post', 'utilise', {
                items: [{ name: 'Lait', quantity: 1, unit: 'l' }],
            })
            expect(await getList()).toMatchObject([{ expiresOn: '2027-01-20' }])
        })

        it.each(['plat=a&personnes=2', 'plat=1&personnes=0', 'plat=1'])(
            'refuse utilise?%s',
            async (query) => {
                expect((await alice('get', `utilise?${query}`)).status).toBe(
                    400
                )
            }
        )
    })
})
