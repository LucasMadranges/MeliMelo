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

describe('suivi', () => {
    let app: TestApp
    let alice: Api
    let bob: Api

    const add = async (path: string, body: object) => {
        const response = await alice<{ id: number }>('post', path, body)
        expect(response.status).toBe(201)

        return response.body.id
    }

    beforeAll(async () => {
        vi.useFakeTimers({
            toFake: ['Date'],
            now: new Date('2027-01-10T12:00:00Z'),
        })
        app = await createTestApp()
        await db.delete(user)
        await createTestUser('Alice')
        await createTestUser('Bob')
        alice = await signInAs(app, 'Alice')
        bob = await signInAs(app, 'Bob')

        await alice('put', 'parametres', { monthStartDay: 25 })
        const maison = await add('types', { name: 'Maison', color: '#111111' })
        const courses = await add('types', {
            name: 'Courses',
            color: '#df8909',
        })
        await add('revenus', { name: 'Salaire', amount: 200000, day: 28 })
        await add('revenus', { name: 'Aide', amount: 10000, day: 5 })
        const charge = { typeId: maison, month: null }
        await add('charges-fixes', {
            ...charge,
            name: 'Loyer',
            amount: 50000,
            day: 5,
        })
        await add('charges-fixes', {
            ...charge,
            name: 'Énergie',
            amount: 30000,
            day: 20,
        })
        await add('epargnes', {
            name: 'Vacances',
            goal: 100000,
            amount: 20000,
            day: 15,
        })
        await add('pochettes', {
            name: 'Courses',
            amount: 40000,
            typeId: courses,
        })
    })

    beforeEach(() => {
        vi.setSystemTime(new Date('2027-01-10T12:00:00Z'))
    })

    afterAll(async () => {
        vi.useRealTimers()
        await app.close()
        await db.$client.end()
    })

    it('renvoie le suivi du mois en cours', async () => {
        const { status, body } = await alice('get', 'suivi')

        expect(status).toBe(200)
        expect(body).toMatchObject({
            period: {
                month: '2027-01',
                start: '2026-12-25',
                end: '2027-01-24',
            },
            date: '2027-01-10',
            restantDate: 160000,
            restantPrevu: 70000,
            pochettes: [
                {
                    name: 'Courses',
                    color: '#df8909',
                    amount: 40000,
                    spent: 0,
                    remaining: 40000,
                },
            ],
            types: [{ name: 'Maison', color: '#111111', total: 50000 }],
            epargnes: [{ name: 'Vacances', goal: 100000, saved: 0 }],
        })
    })

    it('accepte une date à venir', async () => {
        expect(
            (await alice('get', 'suivi?mois=2027-01&date=2027-01-20')).body
        ).toMatchObject({ restantDate: 110000, restantPrevu: 70000 })
    })

    it('renvoie un mois à venir', async () => {
        expect((await alice('get', 'suivi?mois=2027-02')).body).toMatchObject({
            date: '2027-01-25',
            restantDate: 0,
            restantPrevu: 70000,
            types: [],
        })
    })

    it('renvoie un mois passé à sa dernière date', async () => {
        expect((await alice('get', 'suivi?mois=2026-12')).body).toMatchObject({
            date: '2026-12-24',
            restantDate: 0,
            restantPrevu: 0,
        })
    })

    it('refuse une date hors du mois', async () => {
        for (const query of [
            'mois=2027-01&date=2027-01-25',
            'mois=2027-01&date=hier',
            'mois=hier',
        ]) {
            expect((await alice('get', `suivi?${query}`)).status).toBe(400)
        }
    })

    it('ne mélange pas les deux personnes', async () => {
        expect((await bob('get', 'suivi')).body).toMatchObject({
            period: { month: '2027-01', start: '2027-01-01' },
            restantDate: 0,
            restantPrevu: 0,
            pochettes: [],
            types: [],
            epargnes: [],
        })
    })
})
