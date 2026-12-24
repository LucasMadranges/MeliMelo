import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
    type Api,
    createTestApp,
    createTestUser,
    signInAs,
    type TestApp,
} from '../../../test/app'
import { db } from '../../database/database'
import { user } from '../../database/schema'
import { getPeriodOf, getToday } from './period'

interface BudgetType {
    id: number
    name: string
    color: string
}

const courses = { name: 'Courses', color: '#df8909' }

describe('parametres et types', () => {
    let app: TestApp
    let alice: Api
    let bob: Api

    beforeAll(async () => {
        app = await createTestApp()
    })

    beforeEach(async () => {
        await db.delete(user)
        await createTestUser('Alice')
        await createTestUser('Bob')
        alice = await signInAs(app, 'Alice')
        bob = await signInAs(app, 'Bob')
    })

    afterAll(async () => {
        await app.close()
        await db.$client.end()
    })

    it('renvoie 1 par défaut puis le jour choisi, pour chaque personne', async () => {
        expect((await alice('get', 'parametres')).body).toEqual({
            monthStartDay: 1,
            currentMonth: getPeriodOf(getToday(), 1).month,
        })

        expect(
            (await alice('put', 'parametres', { monthStartDay: 25 })).status
        ).toBe(200)

        expect((await alice('get', 'parametres')).body).toEqual({
            monthStartDay: 25,
            currentMonth: getPeriodOf(getToday(), 25).month,
        })
        expect((await bob('get', 'parametres')).body).toMatchObject({
            monthStartDay: 1,
        })
    })

    it.each([0, 32, 2.5, '12', null])(
        'refuse le jour %s',
        async (monthStartDay) => {
            const response = await alice('put', 'parametres', { monthStartDay })

            expect(response.status).toBe(400)
        }
    )

    it('ajoute, modifie, liste et supprime un type', async () => {
        const created = await alice<BudgetType>('post', 'types', courses)
        expect(created.status).toBe(201)
        expect(created.body).toEqual({
            id: expect.any(Number) as number,
            ...courses,
        })

        const { id } = created.body
        const updated = { name: 'Marché', color: '#099bdf' }
        expect((await alice('put', `types/${id}`, updated)).body).toEqual({
            id,
            ...updated,
        })
        expect((await alice('get', 'types')).body).toEqual([{ id, ...updated }])

        expect((await alice('delete', `types/${id}`)).status).toBe(200)
        expect((await alice('get', 'types')).body).toEqual([])
    })

    it.each([
        { name: '', color: '#df8909' },
        { name: '   ', color: '#df8909' },
        { name: 'Courses', color: 'rouge' },
        { name: 'Courses' },
    ])('refuse %o', async (body) => {
        expect((await alice('post', 'types', body)).status).toBe(400)
    })

    it('refuse deux types du même nom', async () => {
        await alice('post', 'types', courses)
        const duplicate = await alice('post', 'types', courses)

        expect(duplicate.status).toBe(409)
        expect(duplicate.body).toMatchObject({
            message: 'Ce type existe déjà',
        })
        expect((await bob('post', 'types', courses)).status).toBe(201)
    })

    it("cache les types de l'autre personne", async () => {
        const { body } = await alice<BudgetType>('post', 'types', courses)

        expect((await bob('get', 'types')).body).toEqual([])
        expect((await bob('put', `types/${body.id}`, courses)).status).toBe(404)
        expect((await bob('delete', `types/${body.id}`)).status).toBe(404)
        expect((await alice('get', 'types')).body).toEqual([body])
    })
})
