import { eq } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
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
import { ingredients, photos, plats, user } from '../../database/schema'

interface Item {
    id: number
}

const pates = {
    name: 'Pâtes à la tomate',
    category: 'plat',
    servings: 4,
    prepMinutes: 10,
    cookMinutes: 15,
    photoId: null,
    ingredients: [
        { name: 'Pâtes', quantity: 400, unit: 'g' },
        { name: 'Tomates', quantity: 0.5, unit: 'kg' },
        { name: 'Sel', quantity: null, unit: 'piece' },
    ],
    etapes: ['Coupe les tomates.', 'Cuis les pâtes.'],
}

describe('Recettes', () => {
    let app: TestApp
    let alice: Api
    let bob: Api

    const add = async (change: object = {}) => {
        const { status, body } = await alice<Item>('post', 'plats', {
            ...pates,
            ...change,
        })
        expect(status).toBe(201)

        return body.id
    }

    const getNames = async () => {
        const { body } = await alice<string[]>('get', 'ingredients')

        return body
    }

    beforeAll(async () => {
        app = await createTestApp()
    })

    beforeEach(async () => {
        await db.delete(user)
        await db.delete(plats)
        await db.delete(ingredients)
        await db.delete(photos)
        await createTestUser('Alice')
        await createTestUser('Bob')
        alice = await signInAs(app, 'Alice', 'recettes')
        bob = await signInAs(app, 'Bob', 'recettes')
    })

    afterAll(async () => {
        await db.delete(user)
        await db.delete(plats)
        await db.delete(ingredients)
        await app.close()
    })

    it.each(['plats', 'ingredients', 'repas?debut=2027-01-11'])(
        'demande une connexion pour %s',
        async (path) => {
            const { status } = await request(app.getHttpServer()).get(
                `/api/recettes/${path}`
            )

            expect(status).toBe(401)
        }
    )

    describe('Plats', () => {
        it('partage un plat complet, dans l’ordre', async () => {
            const id = await add()

            expect((await bob('get', 'plats')).body).toEqual([
                { ...pates, id, favorite: false },
            ])
        })

        it('trie les plats par nom', async () => {
            await add({ name: 'Tarte' })
            await add({ name: 'Curry' })

            expect((await alice('get', 'plats')).body).toMatchObject([
                { name: 'Curry' },
                { name: 'Tarte' },
            ])
        })

        it('modifie un plat, à deux', async () => {
            const id = await add()
            const change = {
                ...pates,
                name: 'Pâtes au pesto',
                cookMinutes: null,
                ingredients: [{ name: 'Pesto', quantity: 1.5, unit: 'piece' }],
                etapes: ['Mélange tout.'],
            }

            expect((await bob('put', `plats/${id}`, change)).status).toBe(200)
            expect((await alice('get', 'plats')).body).toEqual([
                { ...change, id, favorite: false },
            ])
        })

        it('met en favori sans toucher au reste', async () => {
            const id = await add()

            await bob('put', `plats/${id}/favori`, { favorite: true })

            expect((await alice('get', 'plats')).body).toEqual([
                { ...pates, id, favorite: true },
            ])

            // Modifier le plat garde le favori
            await alice('put', `plats/${id}`, pates)
            expect((await alice('get', 'plats')).body).toMatchObject([
                { favorite: true },
            ])
        })

        it('supprime un plat', async () => {
            const id = await add()

            expect((await alice('delete', `plats/${id}`)).status).toBe(200)
            expect((await alice('get', 'plats')).body).toEqual([])
            expect((await alice('delete', `plats/${id}`)).status).toBe(404)
            expect((await alice('put', `plats/${id}`, pates)).status).toBe(404)
            expect(
                (await alice('put', `plats/${id}/favori`, { favorite: true }))
                    .status
            ).toBe(404)
        })

        it.each([
            { name: ' ' },
            { category: 'boisson' },
            { servings: 0 },
            { servings: 51 },
            { prepMinutes: -1 },
            { ingredients: [{ name: '', quantity: 1, unit: 'g' }] },
            { ingredients: [{ name: 'Riz', quantity: 0, unit: 'g' }] },
            { ingredients: [{ name: 'Riz', quantity: 1, unit: 'tonne' }] },
            { etapes: [' '] },
            { etapes: ['a'.repeat(1001)] },
        ])('refuse %j', async (change) => {
            const { status } = await alice('post', 'plats', {
                ...pates,
                ...change,
            })

            expect(status).toBe(400)
            expect((await alice('get', 'plats')).body).toEqual([])
        })

        it('garde la photo utilisée et refuse une photo inconnue', async () => {
            const [used, unused] = await db
                .insert(photos)
                .values([
                    { key: randomUUID(), createdAt: new Date('2020-01-01') },
                    { key: randomUUID(), createdAt: new Date('2020-01-01') },
                ])
                .returning({ id: photos.id })
            const id = await add({ photoId: used.id })

            // Supprimer un autre plat lance le nettoyage des photos
            await alice('delete', `plats/${await add({ name: 'Autre' })}`)

            expect(await db.$count(photos, eq(photos.id, used.id))).toBe(1)
            expect(await db.$count(photos, eq(photos.id, unused.id))).toBe(0)

            await alice('delete', `plats/${id}`)
            expect(await db.$count(photos)).toBe(0)

            expect(
                (await alice('post', 'plats', { ...pates, photoId: 999_999 }))
                    .status
            ).toBe(409)
        })
    })

    describe('Ingrédients', () => {
        it('réutilise un ingrédient, sans tenir compte des majuscules', async () => {
            await add()
            await add({
                name: 'Salade',
                ingredients: [
                    { name: 'tomates', quantity: 2, unit: 'piece' },
                    { name: 'TOMATES', quantity: 1, unit: 'kg' },
                ],
            })

            expect(await getNames()).toEqual(['Pâtes', 'Sel', 'Tomates'])
        })

        it('oublie un ingrédient qui ne sert plus', async () => {
            const id = await add()

            await alice('put', `plats/${id}`, {
                ...pates,
                ingredients: [{ name: 'Riz', quantity: 200, unit: 'g' }],
            })
            expect(await getNames()).toEqual(['Riz'])

            await alice('delete', `plats/${id}`)
            expect(await getNames()).toEqual([])
        })
    })

    describe('Repas', () => {
        const midi = { date: '2027-01-13', moment: 'midi', servings: 2 }

        const getWeek = async (api = alice, start = '2027-01-11') =>
            (await api('get', `repas?debut=${start}`)).body

        it('partage les repas de la semaine demandée', async () => {
            const platId = await add()

            for (const date of ['2027-01-10', '2027-01-17', '2027-01-18']) {
                await alice('put', 'repas', { ...midi, date, platId })
            }
            await alice('put', 'repas', { ...midi, moment: 'soir', platId })
            await alice('put', 'repas', { ...midi, platId })

            expect(await getWeek(bob)).toMatchObject([
                { ...midi, platId },
                { ...midi, moment: 'soir', platId },
                { ...midi, date: '2027-01-17', platId },
            ])
        })

        it('garde un seul plat par repas', async () => {
            const platId = await add()
            const other = await add({ name: 'Curry' })

            await alice('put', 'repas', { ...midi, platId })
            await bob('put', 'repas', { ...midi, platId: other, servings: 6 })

            expect(await getWeek()).toMatchObject([
                { ...midi, platId: other, servings: 6 },
            ])
        })

        it('retire un repas, ou tous ceux d’un plat supprimé', async () => {
            const platId = await add()
            const { body } = await alice<Item>('put', 'repas', {
                ...midi,
                platId,
            })

            expect((await bob('delete', `repas/${body.id}`)).status).toBe(200)
            expect((await bob('delete', `repas/${body.id}`)).status).toBe(404)
            expect(await getWeek()).toEqual([])

            await alice('put', 'repas', { ...midi, platId })
            await alice('delete', `plats/${platId}`)
            expect(await getWeek()).toEqual([])
        })

        it('refuse un plat inconnu ou une valeur fausse', async () => {
            const platId = await add()

            expect(
                (await alice('put', 'repas', { ...midi, platId: 999_999 }))
                    .status
            ).toBe(409)

            for (const change of [
                { date: '2027-02-30' },
                { moment: 'gouter' },
                { servings: 0 },
            ]) {
                expect(
                    (
                        await alice('put', 'repas', {
                            ...midi,
                            platId,
                            ...change,
                        })
                    ).status
                ).toBe(400)
            }

            expect((await alice('get', 'repas?debut=hier')).status).toBe(400)
            expect((await alice('get', 'repas')).status).toBe(400)
        })
    })
})
