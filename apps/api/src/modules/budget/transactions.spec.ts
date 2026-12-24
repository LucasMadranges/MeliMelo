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
import { transactions, user } from '../../database/schema'

interface Transaction {
    id: number
    kind: string
    name: string
    amount: number
    date: string
    typeId: number | null
    epargneId: number | null
    recurring: boolean
}

describe('transactions', () => {
    let app: TestApp
    let alice: Api
    let bob: Api
    let typeId: number
    let epargneId: number

    const setToday = (date: string) =>
        vi.setSystemTime(new Date(`${date}T12:00:00Z`))

    const add = async (path: string, body: object, api = alice) => {
        const response = await api<{ id: number }>('post', path, body)
        expect(response.status).toBe(201)

        return response.body.id
    }

    const list = async (mois?: string) =>
        (
            await alice<Transaction[]>(
                'get',
                `transactions${mois ? `?mois=${mois}` : ''}`
            )
        ).body

    const allDates = async (name: string) =>
        (await db.select().from(transactions))
            .filter((transaction) => transaction.name === name)
            .map((transaction) => transaction.date)
            .sort()

    const depense = (date = '2027-01-08') => ({
        kind: 'depense',
        name: 'Marché',
        amount: 5000,
        date,
        typeId,
        epargneId: null,
    })

    const loyer = (day = 5) => ({
        name: 'Loyer',
        amount: 80000,
        typeId,
        day,
        month: null,
    })

    beforeAll(async () => {
        vi.useFakeTimers({ toFake: ['Date'] })
        setToday('2027-01-10')
        app = await createTestApp()
    })

    beforeEach(async () => {
        setToday('2027-01-10')
        await db.delete(user)
        await createTestUser('Alice')
        await createTestUser('Bob')
        alice = await signInAs(app, 'Alice')
        bob = await signInAs(app, 'Bob')
        await alice('put', 'parametres', { monthStartDay: 25 })
        typeId = await add('types', { name: 'Maison', color: '#df8909' })
        epargneId = await add('epargnes', {
            name: 'Vacances',
            goal: null,
            amount: 20000,
            day: 20,
        })
    })

    afterAll(async () => {
        vi.useRealTimers()
        await app.close()
        await db.$client.end()
    })

    it('ajoute, modifie, liste et supprime une transaction', async () => {
        const id = await add('transactions', depense())
        expect(await list()).toEqual([{ id, ...depense(), recurring: false }])

        const updated = {
            kind: 'epargne',
            name: 'Prime',
            amount: 3000,
            date: '2027-01-09',
            typeId: null,
            epargneId,
        }
        await alice('put', `transactions/${id}`, updated)
        expect(await list()).toEqual([{ id, ...updated, recurring: false }])
        expect((await alice('get', 'epargnes')).body).toMatchObject([
            { saved: 3000 },
        ])

        await alice('delete', `transactions/${id}`)
        expect(await list()).toEqual([])
    })

    it('demande un type pour une dépense et une épargne pour un versement', async () => {
        const invalid = [
            { ...depense(), typeId: null },
            { ...depense(), kind: 'epargne', epargneId: null },
            { ...depense(), kind: 'autre' },
            { ...depense(), date: '2027-02-30' },
            { ...depense(), date: '10/01/2027' },
        ]

        for (const body of invalid) {
            expect((await alice('post', 'transactions', body)).status).toBe(400)
        }
    })

    it('oublie le type quand ce n’est pas une dépense', async () => {
        await add('transactions', { ...depense(), kind: 'revenu' })

        expect(await list()).toMatchObject([{ kind: 'revenu', typeId: null }])
    })

    it("refuse le type ou l'épargne d'une autre personne", async () => {
        const epargne = { ...depense(), kind: 'epargne', epargneId }

        expect((await bob('post', 'transactions', depense())).status).toBe(404)
        expect((await bob('post', 'transactions', epargne)).status).toBe(404)
    })

    it("cache les transactions de l'autre personne", async () => {
        const id = await add('transactions', depense())
        const bobType = await add(
            'types',
            { name: 'Bob', color: '#111111' },
            bob
        )
        const body = { ...depense(), typeId: bobType }

        expect((await bob('get', 'transactions')).body).toEqual([])
        expect((await bob('put', `transactions/${id}`, body)).status).toBe(404)
        expect((await bob('delete', `transactions/${id}`)).status).toBe(404)
        expect(await list()).toHaveLength(1)
    })

    it('ne liste que le mois demandé, du plus récent au plus ancien', async () => {
        for (const date of [
            '2026-12-24',
            '2026-12-25',
            '2027-01-24',
            '2027-01-25',
        ]) {
            await add('transactions', depense(date))
        }

        const dates = async (mois?: string) =>
            (await list(mois)).map((transaction) => transaction.date)
        expect(await dates()).toEqual(['2027-01-24', '2026-12-25'])
        expect(await dates('2026-12')).toEqual(['2026-12-24'])
        expect(await dates('2027-02')).toEqual(['2027-01-25'])
        expect((await alice('get', 'transactions?mois=janvier')).status).toBe(
            400
        )
    })

    it('crée les transactions dues, une seule fois', async () => {
        await add('revenus', { name: 'Salaire', amount: 200000, day: 28 })
        await add('charges-fixes', loyer())
        await add('charges-fixes', { ...loyer(20), name: 'Internet' })
        await add('epargnes', {
            name: 'Projets',
            goal: null,
            amount: 10000,
            day: 6,
        })

        await Promise.all(Array.from({ length: 5 }, () => list()))

        expect(await list()).toMatchObject([
            {
                kind: 'epargne',
                name: 'Projets',
                amount: 10000,
                date: '2027-01-06',
                recurring: true,
            },
            { kind: 'depense', name: 'Loyer', date: '2027-01-05', typeId },
            { kind: 'revenu', name: 'Salaire', date: '2026-12-28' },
        ])
        expect(await list()).toHaveLength(3)
    })

    it('ne recrée pas une transaction supprimée', async () => {
        await add('charges-fixes', loyer())
        const [transaction] = await list()
        await alice('delete', `transactions/${transaction.id}`)

        expect(await list()).toEqual([])
    })

    it('garde une transaction automatique modifiée', async () => {
        await add('charges-fixes', loyer())
        const [{ id }] = await list()
        await alice('put', `transactions/${id}`, {
            ...depense('2027-01-07'),
            name: 'Loyer',
        })

        expect(await list()).toMatchObject([
            { id, date: '2027-01-07', recurring: true },
        ])
    })

    it('rattrape les mois sans ouverture', async () => {
        await add('charges-fixes', loyer())
        setToday('2027-03-10')
        alice = await signInAs(app, 'Alice')
        await list()

        expect(await allDates('Loyer')).toEqual([
            '2027-01-05',
            '2027-02-05',
            '2027-03-05',
        ])
    })

    it('ne modifie pas le passé', async () => {
        const id = await add('charges-fixes', loyer())
        await list()
        await alice('put', `charges-fixes/${id}`, { ...loyer(), amount: 85000 })
        setToday('2027-02-05')

        expect(
            (await list('2027-01')).filter(({ name }) => name === 'Loyer')
        ).toMatchObject([{ amount: 80000 }])
        expect(
            (await list('2027-02')).filter(({ name }) => name === 'Loyer')
        ).toMatchObject([{ amount: 85000 }])
    })

    it('ne crée pas de doublon si le jour du modèle change', async () => {
        const id = await add('charges-fixes', loyer())
        await list()
        await alice('put', `charges-fixes/${id}`, loyer(8))
        await list()

        expect(await allDates('Loyer')).toEqual(['2027-01-05'])
    })

    it('ne crée ni doublon ni trou si le début du mois change', async () => {
        await add('charges-fixes', loyer(28))
        await add('charges-fixes', { ...loyer(5), name: 'Internet' })

        for (const [date, monthStartDay] of [
            ['2027-01-10', 1],
            ['2027-02-10', 31],
            ['2027-03-10', 12],
            ['2027-04-10', 29],
        ] as const) {
            setToday(date)
            alice = await signInAs(app, 'Alice')
            const response = await alice('put', 'parametres', { monthStartDay })
            expect(response.status).toBe(200)
            await list()
        }

        expect(
            (await allDates('Loyer')).map((date) => date.slice(0, 7))
        ).toEqual(['2026-12', '2027-01', '2027-02', '2027-03'])
        expect(
            (await allDates('Internet')).map((date) => date.slice(0, 7))
        ).toEqual(['2027-01', '2027-02', '2027-03', '2027-04'])
    })
})
