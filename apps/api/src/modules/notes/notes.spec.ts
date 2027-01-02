import { eq, sql } from 'drizzle-orm'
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
import { pages, photos, user } from '../../database/schema'

interface Page {
    id: number
    parentId: number | null
    title: string
    isPrivate: boolean
    version: number
    content: object
}

const write = (text: string, photoId?: number) => ({
    type: 'doc',
    content: [
        { type: 'paragraph', content: [{ type: 'text', text }] },
        ...(photoId ? [{ type: 'photo', attrs: { photoId } }] : []),
    ],
})

describe('Notes', () => {
    let app: TestApp
    let alice: Api
    let bob: Api
    let alicePhotos: Api
    let bobPhotos: Api

    const add = async (api: Api, change: object = {}) => {
        const { status, body } = await api<Page>('post', '', {
            title: 'Vacances',
            isPrivate: false,
            ...change,
        })
        expect(status).toBe(201)

        return body.id
    }

    const list = async (api: Api) => (await api<Page[]>('get', '')).body
    const open = async (api: Api, id: number) => await api<Page>('get', `${id}`)
    const save = (api: Api, id: number, change: object = {}) =>
        api<Page>('put', `${id}`, {
            title: 'Vacances',
            content: write('Le ferry'),
            version: 1,
            ...change,
        })

    beforeAll(async () => {
        app = await createTestApp()
    })

    beforeEach(async () => {
        await db.delete(pages)
        await db.delete(user)
        await createTestUser('Alice')
        await createTestUser('Bob')
        alice = await signInAs(app, 'Alice', 'notes')
        bob = await signInAs(app, 'Bob', 'notes')
        alicePhotos = await signInAs(app, 'Alice', 'photos')
        bobPhotos = await signInAs(app, 'Bob', 'photos')
    })

    afterAll(async () => {
        await db.delete(pages)
        await db.delete(user)
        await app.close()
    })

    it.each(['', '/1', '/recherche?q=a'])(
        'demande une connexion pour notes%s',
        async (path) => {
            const { status } = await request(app.getHttpServer()).get(
                `/api/notes${path}`
            )

            expect(status).toBe(401)
        }
    )

    it('partage « Nos notes » et garde « Mes notes » pour soi', async () => {
        const shared = await add(alice)
        const own = await add(alice, { title: 'Journal', isPrivate: true })

        expect(await list(alice)).toHaveLength(2)
        expect(await list(bob)).toEqual([
            {
                id: shared,
                parentId: null,
                title: 'Vacances',
                icon: null,
                isPrivate: false,
                updatedAt: expect.any(String) as string,
                updatedBy: 'Alice',
            },
        ])

        const answers = [
            await open(bob, own),
            await save(bob, own),
            await bob('put', `${own}/icone`, { icon: '🎁' }),
            await bob('put', `${own}/place`, {
                parentId: null,
                isPrivate: false,
            }),
            await bob('post', '', { title: 'x', parentId: own }),
            await bob('delete', `${own}`),
        ]
        expect(answers.map(({ status }) => status)).toEqual(Array(6).fill(404))
        expect((await open(alice, own)).status).toBe(200)
    })

    it('enregistre le titre, le contenu et qui a modifié', async () => {
        const id = await add(alice)
        const { status, body } = await save(bob, id, { title: ' Été ' })

        expect(status).toBe(200)
        expect(body).toMatchObject({ version: 2, updatedBy: 'Bob' })
        expect((await open(alice, id)).body).toMatchObject({
            title: 'Été',
            content: write('Le ferry'),
            version: 2,
            updatedBy: 'Bob',
        })
    })

    it('accepte une page sans titre et une longue page', async () => {
        const id = await add(alice, { title: '' })
        const content = write('mot '.repeat(100_000))

        expect((await save(alice, id, { title: '', content })).status).toBe(200)
    })

    it("refuse d'écraser ce que l'autre vient d'écrire", async () => {
        const id = await add(alice)
        await save(bob, id)
        const { status } = await save(alice, id, { content: write('Train') })

        expect(status).toBe(409)
        expect((await open(alice, id)).body.content).toEqual(write('Le ferry'))
    })

    it('ne garde qu’un de deux envois simultanés', async () => {
        const id = await add(alice)
        const answers = await Promise.all([save(alice, id), save(bob, id)])

        expect(answers.map(({ status }) => status).sort()).toEqual([200, 409])
    })

    it.each([
        { content: 'texte' },
        { content: { type: 'paragraph' } },
        { title: 'x'.repeat(201) },
        { version: null },
    ])('refuse %j', async (change) => {
        expect((await save(alice, await add(alice), change)).status).toBe(400)
    })

    it('crée une copie avec son contenu', async () => {
        const id = await add(alice)
        const copy = await add(alice, {
            parentId: id,
            content: write('Copie'),
        })

        expect((await open(bob, copy)).body).toMatchObject({
            parentId: id,
            content: write('Copie'),
        })
    })

    it('range une sous-page dans le même espace que sa page', async () => {
        const own = await add(alice, { isPrivate: true })
        await add(alice, { parentId: own, isPrivate: false })

        expect(await list(bob)).toEqual([])
    })

    it('change d’espace avec ses sous-pages', async () => {
        const id = await add(alice)
        const child = await add(alice, { parentId: id })
        const grandchild = await add(alice, { parentId: child })
        const other = await add(alice, { title: 'Autre' })
        await alice('put', `${id}/place`, { parentId: null, isPrivate: true })

        expect((await list(bob)).map((page) => page.id)).toEqual([other])
        expect((await open(alice, grandchild)).body.isPrivate).toBe(true)

        // Déplacée dans une page partagée, elle le devient
        await alice('put', `${id}/place`, { parentId: other, isPrivate: true })
        expect(await list(bob)).toHaveLength(4)
        expect((await open(bob, id)).body.parentId).toBe(other)
    })

    it('refuse de ranger une page dans elle-même', async () => {
        const id = await add(alice)
        const child = await add(alice, { parentId: id })

        for (const parentId of [id, child]) {
            expect(
                (
                    await alice('put', `${id}/place`, {
                        parentId,
                        isPrivate: false,
                    })
                ).status
            ).toBe(400)
        }
    })

    it('change l’icône sans toucher à la version', async () => {
        const id = await add(alice)
        await alice('put', `${id}/icone`, { icon: '👩‍👧' })

        expect((await open(alice, id)).body).toMatchObject({
            icon: '👩‍👧',
            version: 1,
        })
        expect(
            (await alice('put', `${id}/icone`, { icon: 'plage' })).status
        ).toBe(400)
        expect((await alice('put', `${id}/icone`, { icon: null })).status).toBe(
            200
        )
    })

    it('supprime la page et ses sous-pages', async () => {
        const id = await add(alice)
        await add(alice, { parentId: await add(alice, { parentId: id }) })

        expect((await bob('delete', `${id}`)).status).toBe(200)
        expect(await list(alice)).toEqual([])
    })

    it('cherche dans les titres et le contenu visibles', async () => {
        const id = await add(alice, { title: 'Été' })
        await save(alice, id, {
            title: 'Été',
            content: write('Réserver le ferry'),
        })
        await add(alice, { title: 'Ferry secret', isPrivate: true })
        const search = async (api: Api, query: string) =>
            (await api<object[]>('get', `recherche?q=${query}`)).body

        expect(await search(bob, 'FERRY')).toEqual([
            {
                id,
                title: 'Été',
                icon: null,
                isPrivate: false,
                extract: 'Réserver le ferry',
            },
        ])
        expect(await search(alice, 'ferry')).toHaveLength(2)
        expect(await search(bob, 'ete')).toMatchObject([{ extract: null }])
        expect(await search(bob, '%20')).toEqual([])
    })

    it('retrouve les cinq dernières notes que chacun a modifiées', async () => {
        const recent = async (api: Api) =>
            (await api<Page[]>('get', 'recentes')).body.map(({ id }) => id)

        const shared = await add(alice)
        const own = await add(alice, { isPrivate: true })
        const other = await add(bob)
        expect(await recent(alice)).toEqual([own, shared])
        expect(await recent(bob)).toEqual([other])

        // Bob passe après Alice : la note reste dans les deux listes
        await save(alice, shared)
        await save(bob, shared, { version: 2 })
        expect(await recent(alice)).toEqual([shared, own])
        expect(await recent(bob)).toEqual([shared, other])

        // Rendue privée par Bob, Alice ne la voit plus
        await bob('put', `${shared}/place`, { parentId: null, isPrivate: true })
        expect(await recent(alice)).toEqual([own])

        for (let count = 0; count < 5; count++) await add(alice)
        expect(await recent(alice)).toHaveLength(5)
        expect(await recent(alice)).not.toContain(own)
    })

    it('garde les notes partagées quand le compte est supprimé', async () => {
        const id = await add(alice)
        await add(alice, { isPrivate: true })
        await db.delete(user).where(eq(user.firstName, 'Alice'))

        expect(await list(bob)).toMatchObject([{ id, updatedBy: null }])
        expect(await db.$count(pages)).toBe(1)
    })

    describe('Photos', () => {
        const jpeg = Buffer.concat([
            Buffer.from([0xff, 0xd8, 0xff]),
            Buffer.from('photo'),
        ])

        const upload = async () => {
            const signIn = await request(app.getHttpServer())
                .post('/api/auth/sign-in/email')
                .set('Origin', 'http://localhost:3000')
                .send({ email: 'alice@test.fr', password: 'motdepasse-test' })
            const response = await request(app.getHttpServer())
                .post('/api/photos')
                .set('Cookie', signIn.get('Set-Cookie') ?? [])
                .attach('photo', jpeg, 'photo.jpg')

            return (response.body as { id: number }).id
        }

        it('cache à l’autre les photos d’une note privée', async () => {
            const photoId = await upload()
            const own = await add(alice, { isPrivate: true })
            await save(alice, own, { content: write('Chut', photoId) })

            expect((await alicePhotos('get', `${photoId}`)).status).toBe(200)
            expect((await bobPhotos('get', `${photoId}`)).status).toBe(404)

            // Aussi dans une page partagée : ce n'est plus un secret
            await add(alice, { content: write('Regarde', photoId) })
            expect((await bobPhotos('get', `${photoId}`)).status).toBe(200)
        })

        it('ne dévoile pas une photo privée en la citant ailleurs', async () => {
            const photoId = await upload()
            const own = await add(alice, { isPrivate: true })
            await save(alice, own, { content: write('Chut', photoId) })

            const id = await add(bob, { content: write('Vu', photoId) })
            await save(bob, id, { content: write('Vu', photoId) })

            expect((await bobPhotos('get', `${photoId}`)).status).toBe(404)
        })

        it('garde une photo retirée du texte tant que la page existe', async () => {
            const photoId = await upload()
            const id = await add(alice)
            await save(alice, id, { content: write('Avec', photoId) })
            await save(alice, id, { content: write('Sans'), version: 2 })
            await db
                .update(photos)
                .set({ createdAt: sql`now() - interval '2 hours'` })
            await alice('delete', `${await add(alice)}`)

            expect((await bobPhotos('get', `${photoId}`)).status).toBe(200)

            await alice('delete', `${id}`)
            expect((await bobPhotos('get', `${photoId}`)).status).toBe(404)
        })
    })
})
