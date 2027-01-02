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
    ingredients,
    medicaments,
    medicamentsOfficiels,
    user,
} from '../../database/schema'

interface Medicament {
    id: number
    name: string
    isLow: boolean
    isOrdered: boolean
    boites: { id: number; quantity: number | null; expiresOn: string | null }[]
}

interface Article {
    id: number
    name: string
    rayon: string
    checked: boolean
}

const doliprane = {
    name: 'Doliprane 1000 mg',
    unit: 'comprime',
    usages: ['douleur'],
    threshold: 8,
    notes: null,
    photoId: null,
    quantity: 16,
    expiresOn: '2028-06-30',
}
const code = '3400935955838'

describe('Pharmacie', () => {
    let app: TestApp
    let alice: Api
    let bob: Api
    let courses: Api

    const getList = async (api = alice) =>
        (await api<Medicament[]>('get', '')).body
    const getFirst = async () => (await getList())[0]
    const getArticles = async () =>
        (await courses<Article[]>('get', '')).body.map(
            ({ name, rayon }) => `${name} (${rayon})`
        )

    const add = async (change: object = {}) => {
        const { status, body } = await alice<{ id: number }>('post', '', {
            ...doliprane,
            ...change,
        })
        expect(status).toBe(201)

        return body.id
    }

    const setQuantity = async (quantity: number) => {
        const [{ id, expiresOn }] = (await getFirst()).boites
        const { status } = await alice('put', `boites/${id}`, {
            quantity,
            expiresOn,
        })
        expect(status).toBe(200)
    }

    const clean = async () => {
        await db.delete(user)
        await db.delete(medicaments)
        await db.delete(medicamentsOfficiels)
        await db.delete(articles)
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
        alice = await signInAs(app, 'Alice', 'pharmacie')
        bob = await signInAs(app, 'Bob', 'pharmacie')
        courses = await signInAs(app, 'Alice', 'courses')
    })
    afterEach(() => {
        vi.restoreAllMocks()
    })
    afterAll(async () => {
        await clean()
        vi.useRealTimers()
        await app.close()
    })

    it('partage les médicaments entre les comptes', async () => {
        await add({ notes: ' Recopié de la notice ' })

        expect(await getList(bob)).toMatchObject([
            {
                name: 'Doliprane 1000 mg',
                usages: ['douleur'],
                notes: 'Recopié de la notice',
                isLow: false,
                isOrdered: false,
                boites: [{ quantity: 16, expiresOn: '2028-06-30' }],
            },
        ])
    })

    it('refuse une fiche non valide', async () => {
        for (const change of [
            { name: ' ' },
            { unit: 'caisse' },
            { usages: ['magie'] },
            { threshold: -1 },
            { quantity: 0 },
            { expiresOn: '2028-02-31' },
            { code: 'abc' },
        ]) {
            const { status } = await alice('post', '', {
                ...doliprane,
                ...change,
            })
            expect(status, JSON.stringify(change)).toBe(400)
        }
    })

    it('refuse deux fiches du même nom', async () => {
        await add()

        const { status } = await alice('post', '', {
            ...doliprane,
            name: 'DOLIPRANE 1000 MG',
        })
        expect(status).toBe(409)
    })

    it('modifie et supprime une fiche', async () => {
        const id = await add()

        await alice('put', `${id}`, { ...doliprane, name: 'Dafalgan 1 g' })
        expect((await getFirst()).name).toBe('Dafalgan 1 g')

        expect((await alice('delete', `${id}`)).status).toBe(200)
        expect(await getList()).toEqual([])
        expect((await alice('delete', `${id}`)).status).toBe(404)
        expect((await alice('put', `${id}`, doliprane)).status).toBe(404)
    })

    it('garde une date par boîte et réunit les boîtes identiques', async () => {
        const id = await add()
        const path = `${id}/boites`

        await alice('post', path, { quantity: 8, expiresOn: '2027-03-31' })
        await alice('post', path, { quantity: 8, expiresOn: '2028-06-30' })

        expect((await getFirst()).boites).toMatchObject([
            { quantity: 8, expiresOn: '2027-03-31' },
            { quantity: 24, expiresOn: '2028-06-30' },
        ])
    })

    it('retire une boîte', async () => {
        await add({ threshold: null })
        const [{ id }] = (await getFirst()).boites

        expect((await alice('delete', `boites/${id}`)).status).toBe(200)
        expect(await getFirst()).toMatchObject({ boites: [], isLow: true })
        expect(await getArticles()).toEqual([])
    })

    describe('avec Courses', () => {
        it("s'ajoute tout seul une fois sous le seuil", async () => {
            await add()
            await setQuantity(9)
            expect(await getArticles()).toEqual([])

            await setQuantity(8)
            await setQuantity(7)

            expect(await getArticles()).toEqual([
                'Doliprane 1000 mg (pharmacie)',
            ])
            expect(await getFirst()).toMatchObject({
                isLow: true,
                isOrdered: true,
            })
        })

        it('compte toutes les boîtes', async () => {
            const id = await add()
            await alice('post', `${id}/boites`, {
                quantity: 8,
                expiresOn: '2029-01-31',
            })
            await setQuantity(4)

            expect((await getFirst()).isLow).toBe(false)
            expect(await getArticles()).toEqual([])
        })

        it("n'ajoute rien sans seuil ni quantité", async () => {
            await add({ threshold: null, quantity: 1 })
            await add({ name: 'Crème', unit: 'tube', quantity: null })

            expect(await getArticles()).toEqual([])
        })

        it('ne revient pas après avoir été retiré à la main', async () => {
            await add({ quantity: 8 })
            const { body } = await courses<Article[]>('get', '')
            await courses('delete', `${body[0].id}`)
            await setQuantity(7)

            expect(await getArticles()).toEqual([])
            expect(await getFirst()).toMatchObject({
                isLow: true,
                isOrdered: false,
            })
        })

        it('peut être ajouté à la main, sans doublon', async () => {
            const id = await add({ threshold: null })

            await alice('post', `${id}/courses`)
            await alice('post', `${id}/courses`)

            expect(await getArticles()).toHaveLength(1)
        })

        it('quitte les courses quand une boîte est rangée', async () => {
            const id = await add({ quantity: 4 })
            expect(await getArticles()).toHaveLength(1)

            await alice('post', `${id}/boites`, {
                quantity: 16,
                expiresOn: '2029-01-31',
            })
            expect(await getArticles()).toEqual([])
            expect((await getFirst()).isLow).toBe(false)

            // Racheté : il peut donc revenir
            await setQuantity(1)
            expect(await getArticles()).toEqual([])
            await alice('put', `${id}`, { ...doliprane, threshold: 20 })
            expect(await getArticles()).toHaveLength(1)
        })

        it("s'ajoute quand il n'y en a plus, même sans seuil", async () => {
            const id = await add({ threshold: null })

            expect((await alice('post', `${id}/fin`)).status).toBe(201)

            expect(await getFirst()).toMatchObject({
                boites: [],
                isLow: true,
                isOrdered: true,
            })
            expect(await getArticles()).toHaveLength(1)
        })

        it('quitte les courses avec sa fiche', async () => {
            const id = await add({ quantity: 4 })
            await alice('delete', `${id}`)

            expect(await getArticles()).toEqual([])
        })

        it("n'est pas proposé comme ingrédient d'un plat", async () => {
            await add({ quantity: 4 })
            const recettes = await signInAs(app, 'Alice', 'recettes')

            expect((await recettes('get', 'ingredients')).body).toEqual([])
        })

        it('reste à reprendre quand le panier est vidé', async () => {
            await add({ quantity: 4 })
            const { body } = await courses<Article[]>('get', '')
            await courses('put', `${body[0].id}/coche`, { checked: true })
            expect((await getFirst()).isOrdered).toBe(true)
            await courses('delete', 'panier')

            expect(await getFirst()).toMatchObject({
                isLow: true,
                isOrdered: false,
            })
        })
    })

    describe('scan', () => {
        const mockFiles = () =>
            vi
                .spyOn(globalThis, 'fetch')
                .mockImplementation((url) =>
                    Promise.resolve(
                        new Response(
                            String(url as string).includes('CIP')
                                ? `1\t1\tplaquette(s) de 8 comprimé(s)\tx\tx\tx\t${code}`
                                : Buffer.from(
                                      '1\tDOLIPRANE 1000 mg, comprimé',
                                      'latin1'
                                  )
                        )
                    )
                )

        it('trouve le nom sans envoyer le code', async () => {
            const fetched = mockFiles()
            const { body } = await alice('get', `codes/${code}`)

            expect(body).toEqual({
                code,
                medicamentId: null,
                name: 'Doliprane 1000 mg',
                quantity: 8,
                unit: 'comprime',
            })
            expect(JSON.stringify(fetched.mock.calls)).not.toContain(code)

            await alice('get', `codes/${code}`)
            expect(fetched).toHaveBeenCalledTimes(2)
        })

        it('reconnaît un médicament déjà dans la pharmacie', async () => {
            mockFiles()
            const id = await add()
            const { body } = await alice('get', `codes/${code}`)

            expect(body).toMatchObject({ medicamentId: id, quantity: 8 })
        })

        it('retient le nom choisi', async () => {
            mockFiles()
            const other = '3400930000009'
            expect((await alice('get', `codes/${other}`)).status).toBe(404)

            const id = await add({
                name: 'Pansements',
                unit: 'piece',
                quantity: 20,
                code: other,
            })

            expect((await alice('get', `codes/${other}`)).body).toEqual({
                code: other,
                medicamentId: id,
                name: 'Pansements',
                quantity: 20,
                unit: 'piece',
            })
        })

        it('prévient si le site ne répond pas', async () => {
            vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error())

            expect((await alice('get', `codes/${code}`)).status).toBe(503)
        })

        it('garde les noms connus si la mise à jour échoue', async () => {
            await db.insert(medicamentsOfficiels).values({
                code,
                name: 'Doliprane 1000 mg',
                quantity: 8,
                unit: 'comprime',
                importedAt: new Date('2026-10-01'),
            })
            const fetched = vi
                .spyOn(globalThis, 'fetch')
                .mockImplementation(() =>
                    Promise.resolve(new Response('<html>Maintenance</html>'))
                )

            expect((await alice('get', `codes/${code}`)).status).toBe(200)
            await vi.waitFor(() => expect(fetched).toHaveBeenCalledTimes(2))
            expect((await alice('get', `codes/${code}`)).status).toBe(200)
        })
    })
})
