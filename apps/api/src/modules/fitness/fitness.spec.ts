import { eq } from 'drizzle-orm'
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

interface Exercice {
    id: number
    name: string
    drawing: string
    met: number
    custom: boolean
}

interface Programme {
    id: number
    name: string
    rounds: number
    exercices: { exerciceId: number; name: string; quantity: number }[]
}

const sautes = { name: 'Squats lents', zone: 'jambes', drawing: 'squats' }

const course = {
    kind: 'course',
    name: 'Course à pied',
    date: '2027-01-13',
    duration: 1920,
    distance: 5200,
    calories: 370,
}

describe('Fitness', () => {
    let app: TestApp
    let alice: Api
    let bob: Api

    const getExercice = async (api: Api, name: string) => {
        const { body } = await api<Exercice[]>('get', 'exercices')

        return body.find((exercice) => exercice.name === name)!
    }

    beforeAll(async () => {
        vi.useFakeTimers({
            toFake: ['Date'],
            now: new Date('2027-01-16T12:00:00Z'),
        })
        app = await createTestApp()
    })

    beforeEach(async () => {
        await db.delete(user)
        await createTestUser('Alice')
        await createTestUser('Bob')
        alice = await signInAs(app, 'Alice', 'fitness')
        bob = await signInAs(app, 'Bob', 'fitness')
    })

    afterAll(async () => {
        await db.delete(user)
        await app.close()
        vi.useRealTimers()
    })

    describe('Paramètres', () => {
        it('propose 20 secondes de repos, sans poids', async () => {
            const { body } = await alice('get', 'parametres')

            expect(body).toEqual({ weight: null, rest: 20 })
        })

        it('garde les réglages de chacun', async () => {
            await alice('put', 'parametres', { weight: 70_000, rest: 30 })
            await alice('put', 'parametres', { weight: 71_500, rest: 30 })

            expect((await alice('get', 'parametres')).body).toEqual({
                weight: 71_500,
                rest: 30,
            })
            expect((await bob('get', 'parametres')).body).toEqual({
                weight: null,
                rest: 20,
            })
        })

        it.each([{ weight: 5000 }, { rest: 2 }, { rest: 1000 }])(
            'refuse %o',
            async (change) => {
                const { status } = await alice('put', 'parametres', {
                    weight: 70_000,
                    rest: 20,
                    ...change,
                })

                expect(status).toBe(400)
            }
        )
    })

    describe('Exercices', () => {
        it('propose les exercices de base à tout le monde', async () => {
            const { body } = await alice<Exercice[]>('get', 'exercices')

            expect(body).toHaveLength(20)
            expect(body.every(({ custom }) => !custom)).toBe(true)
        })

        it('ajoute un exercice personnel, avec l’effort du dessin choisi', async () => {
            const { met } = await getExercice(alice, 'Squats')
            const { status, body } = await alice('post', 'exercices', sautes)

            expect(status).toBe(201)
            expect(body).toMatchObject({ ...sautes, met, custom: true })
            expect(await getExercice(bob, 'Squats lents')).toBeUndefined()
        })

        it('refuse un dessin inconnu', async () => {
            const { status } = await alice('post', 'exercices', {
                ...sautes,
                drawing: 'inconnu',
            })

            expect(status).toBe(400)
        })

        it('modifie et supprime seulement ses exercices', async () => {
            const { body } = await alice<Exercice>('post', 'exercices', sautes)
            const path = `exercices/${body.id}`
            const base = await getExercice(alice, 'Squats')

            expect((await bob('put', path, sautes)).status).toBe(404)
            expect((await bob('delete', path)).status).toBe(404)
            expect(
                (await alice('put', `exercices/${base.id}`, sautes)).status
            ).toBe(404)
            expect((await alice('delete', `exercices/${base.id}`)).status).toBe(
                404
            )
            expect(
                (await alice('put', path, { ...sautes, name: 'Lents' })).body
            ).toMatchObject({ name: 'Lents' })
            expect((await alice('delete', path)).status).toBe(200)
        })

        it('refuse de supprimer un exercice utilisé', async () => {
            const { body } = await alice<Exercice>('post', 'exercices', sautes)
            await alice('post', 'programmes', {
                name: 'Matin',
                rounds: 1,
                exercices: [
                    { exerciceId: body.id, unit: 'repetitions', quantity: 10 },
                ],
            })

            expect((await alice('delete', `exercices/${body.id}`)).status).toBe(
                409
            )

            // Le compte, lui, se supprime avec tout son contenu
            await db.delete(user).where(eq(user.name, 'Alice Durand'))

            expect(await db.$count(user)).toBe(1)
        })
    })

    describe('Programmes', () => {
        const create = async (names: string[] = []) => {
            const exercices = await Promise.all(
                names.map(async (name, index) => ({
                    exerciceId: (await getExercice(alice, name)).id,
                    unit: 'repetitions',
                    quantity: index + 10,
                }))
            )

            return alice<Programme>('post', 'programmes', {
                name: 'Réveil sportif',
                rounds: 3,
                exercices,
            })
        }

        it('crée un programme vide, puis ses exercices dans l’ordre', async () => {
            const { status, body } = await create()

            expect(status).toBe(201)
            expect(body).toMatchObject({ rounds: 3, exercices: [] })

            const squats = await getExercice(alice, 'Squats')
            const pompes = await getExercice(alice, 'Pompes')
            const items = [pompes, squats, pompes].map(({ id }, index) => ({
                exerciceId: id,
                unit: index ? 'repetitions' : 'secondes',
                quantity: 10 + index,
            }))
            await alice('put', `programmes/${body.id}`, {
                name: 'Réveil',
                rounds: 2,
                exercices: items,
            })
            const { body: list } = await alice<Programme[]>('get', 'programmes')

            expect(list).toHaveLength(1)
            expect(list[0]).toMatchObject({ name: 'Réveil', rounds: 2 })
            expect(list[0].exercices).toMatchObject([
                { name: 'Pompes', unit: 'secondes', quantity: 10 },
                { name: 'Squats', quantity: 11 },
                { name: 'Pompes', quantity: 12 },
            ])
        })

        it('reste privé', async () => {
            const { body } = await create(['Squats'])
            const path = `programmes/${body.id}`
            const change = { name: 'Vol', rounds: 1, exercices: [] }

            expect((await bob('get', 'programmes')).body).toEqual([])
            expect((await bob('put', path, change)).status).toBe(404)
            expect((await bob('delete', path)).status).toBe(404)
            expect(
                (await alice<Programme[]>('get', 'programmes')).body[0]
                    .exercices
            ).toHaveLength(1)
        })

        it("refuse l'exercice d'une autre personne", async () => {
            const { body } = await bob<Exercice>('post', 'exercices', sautes)
            const { status } = await alice('post', 'programmes', {
                name: 'Matin',
                rounds: 1,
                exercices: [
                    { exerciceId: body.id, unit: 'repetitions', quantity: 10 },
                ],
            })

            expect(status).toBe(409)
            expect((await alice('get', 'programmes')).body).toEqual([])
        })

        it.each([
            { rounds: 0 },
            { rounds: 21 },
            { name: ' ' },
            { exercices: [{ exerciceId: 1, unit: 'heures', quantity: 1 }] },
            { exercices: [{ exerciceId: 1, unit: 'secondes', quantity: 0 }] },
        ])('refuse %o', async (change) => {
            const { status } = await alice('post', 'programmes', {
                name: 'Matin',
                rounds: 1,
                exercices: [],
                ...change,
            })

            expect(status).toBe(400)
        })

        it('supprime un programme', async () => {
            const { body } = await create(['Squats'])

            expect(
                (await alice('delete', `programmes/${body.id}`)).status
            ).toBe(200)
            expect((await alice('get', 'programmes')).body).toEqual([])
        })
    })

    describe('Activités', () => {
        it('liste les activités, la plus récente en premier', async () => {
            await alice('post', 'activites', course)
            await alice('post', 'activites', {
                ...course,
                kind: 'velo',
                name: 'Vélo',
                date: '2027-01-16',
                calories: null,
            })
            await alice('post', 'activites', {
                kind: 'renfo',
                name: 'Réveil sportif',
                date: '2027-01-11',
                duration: 900,
            })

            expect((await alice('get', 'activites')).body).toMatchObject([
                { name: 'Vélo', calories: null },
                { name: 'Course à pied', distance: 5200, calories: 370 },
                { name: 'Réveil sportif', distance: null },
            ])
            expect((await bob('get', 'activites')).body).toEqual([])
        })

        it('modifie et supprime seulement ses activités', async () => {
            const { body } = await alice<{ id: number }>(
                'post',
                'activites',
                course
            )
            const path = `activites/${body.id}`

            expect((await bob('put', path, course)).status).toBe(404)
            expect((await bob('delete', path)).status).toBe(404)
            expect(
                (await alice('put', path, { ...course, distance: null })).body
            ).toMatchObject({ distance: null })
            expect((await alice('delete', path)).status).toBe(200)
        })

        it.each([
            { date: '2027-01-17' },
            { duration: 0 },
            { duration: 90_000 },
            { distance: 0 },
            { calories: -1 },
            { kind: 'natation' },
        ])('refuse %o', async (change) => {
            const { status } = await alice('post', 'activites', {
                ...course,
                ...change,
            })

            expect(status).toBe(400)
        })
    })
})
