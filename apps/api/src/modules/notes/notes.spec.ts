import { eq, sql } from 'drizzle-orm'
import request from 'supertest'
import * as Y from 'yjs'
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
import { type OpenNote, openNote } from '../../../test/note'
import { db } from '../../database/database'
import { pages, photos, user } from '../../database/schema'
import { NotesService } from './notes.service'

interface Page {
    id: number
    parentId: number | null
    title: string
    isPrivate: boolean
}

const write = (text: string) => ({
    type: 'doc' as const,
    content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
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
    const getPage = async (id: number) =>
        (await db.select().from(pages).where(eq(pages.id, id)))[0]

    const notes: OpenNote[] = []
    const open = async (...args: [string | null, number, string?]) => {
        const note = await openNote(app, ...args)
        notes.push(note)

        return note
    }

    // Ouvre la page, la modifie, puis la quitte
    const edit = async (
        firstName: string,
        id: number,
        change: (note: OpenNote) => Promise<void>
    ) => {
        const note = await open(firstName, id)
        await change(note)
        const api = firstName === 'Alice' ? alice : bob
        const { status } = await api('post', `${id}/enregistrement`)
        expect(status).toBe(201)
        note.close()
    }

    beforeAll(async () => {
        app = await createTestApp()
        await app.listen(0, '127.0.0.1')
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

    afterEach(() => {
        for (const note of notes.splice(0)) note.close()
    })

    afterAll(async () => {
        await db.delete(pages)
        await db.delete(user)
        await app.close()
    })

    it.each(['', '/recentes', '/recherche?q=a'])(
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
            await bob('post', `${own}/enregistrement`),
            await bob('put', `${own}/icone`, { icon: '🎁' }),
            await bob('put', `${own}/place`, {
                parentId: null,
                isPrivate: false,
            }),
            await bob('post', '', { title: 'x', parentId: own }),
            await bob('delete', `${own}`),
        ]
        expect(answers.map(({ status }) => status)).toEqual(Array(5).fill(404))
        expect((await open('Bob', own)).isRefused()).toBe(true)
        expect((await open('Alice', own)).isRefused()).toBe(false)
    })

    it('enregistre le titre, le contenu et qui a modifié', async () => {
        const id = await add(alice)
        await edit('Bob', id, async (note) => {
            await note.setTitle(' Été ')
            await note.write('Le ferry')
        })

        expect(await list(alice)).toMatchObject([
            { title: 'Été', updatedBy: 'Bob' },
        ])
        expect(await getPage(id)).toMatchObject({
            content: write('Le ferry'),
            text: 'Le ferry',
        })
    })

    it('enregistre tout seul après une pause', async () => {
        const id = await add(alice)
        const note = await open('Alice', id)
        await note.write('Le ferry')

        await expect
            .poll(async () => (await getPage(id)).text, { timeout: 3000 })
            .toBe('Le ferry')
    })

    it('garde les modifications de chacun si l’enregistrement échoue', async () => {
        const id = await add(alice)
        vi.spyOn(console, 'error').mockImplementation(() => {})
        vi.spyOn(app.get(NotesService), 'save').mockRejectedValueOnce(
            new Error('Base de données arrêtée')
        )

        await edit('Bob', id, (note) => note.write('ferry '))
        expect((await getPage(id)).text).toBe('')
        await edit('Alice', id, (note) => note.write('train '))
        vi.restoreAllMocks()

        expect((await getPage(id)).text).toBe('train ferry ')
        expect((await bob<Page[]>('get', 'recentes')).body).toHaveLength(1)
    })

    it('accepte une page sans titre et une longue page', async () => {
        const id = await add(alice, { title: '' })
        await edit('Alice', id, (note) => note.write('mot '.repeat(100_000)))

        expect((await getPage(id)).text).toHaveLength(400_000)
    })

    it('réunit ce que les deux écrivent en même temps', async () => {
        const id = await add(alice)
        const mine = await open('Alice', id)
        const other = await open('Bob', id)
        await Promise.all([mine.write('ferry '), other.write('train ')])

        const isComplete = (note: OpenNote) =>
            note.getText().includes('ferry') && note.getText().includes('train')
        await mine.waitFor(() => isComplete(mine) && isComplete(other))
        expect(mine.getText()).toBe(other.getText())

        await alice('post', `${id}/enregistrement`)
        const { text } = await getPage(id)
        expect(text).toContain('ferry')
        expect(text).toContain('train')
    })

    it('convertit une ancienne note une seule fois', async () => {
        const id = await add(alice)
        await db
            .update(pages)
            .set({ content: write('Le ferry') })
            .where(eq(pages.id, id))
        const before = await getPage(id)

        for (const firstName of ['Alice', 'Bob']) {
            const note = await open(firstName, id)
            expect(note.document.getText('title').toJSON()).toBe('Vacances')
            expect(note.getText()).toBe('<paragraph>Le ferry</paragraph>')
            note.close()
        }

        // L'ouvrir n'est pas la modifier
        expect(await getPage(id)).toEqual({
            ...before,
            state: expect.any(Uint8Array) as Uint8Array,
        })
    })

    it('ne compte pas une ligne vide ajoutée à la fin', async () => {
        const id = await add(alice)
        const { updatedAt } = await getPage(id)
        await edit('Bob', id, async ({ document, waitFor }) => {
            document
                .getXmlFragment('content')
                .push([new Y.XmlElement('paragraph')])
            await waitFor(() => true)
        })

        expect(await getPage(id)).toMatchObject({ updatedAt })
        expect((await bob<Page[]>('get', 'recentes')).body).toEqual([])
    })

    it.each([
        ['sans connexion', null, undefined],
        ['depuis un autre site', 'Alice', 'https://ailleurs.test'],
    ])('refuse d’ouvrir une page %s', async (_, firstName, origin) => {
        const note = await open(firstName, await add(alice), origin)

        expect(note.isRefused()).toBe(true)
        expect(note.getText()).toBe('')
    })

    it('refuse un compte dont le mot de passe est temporaire', async () => {
        const id = await add(alice)
        await db
            .update(user)
            .set({ invitedAt: new Date() })
            .where(eq(user.firstName, 'Bob'))

        expect((await open('Bob', id)).isRefused()).toBe(true)
    })

    it('ferme la page chez l’autre quand elle devient privée', async () => {
        const id = await add(alice)
        const child = await add(alice, { parentId: id })
        const mine = await open('Alice', child)
        const other = await open('Bob', child)
        await alice('put', `${id}/place`, { parentId: null, isPrivate: true })

        await other.waitFor(other.isRefused)
        await mine.write('Chut')
        expect(mine.isRefused()).toBe(false)
        expect(other.getText()).not.toContain('Chut')
    })

    it('ferme la page supprimée par l’autre', async () => {
        const id = await add(alice)
        const note = await open('Alice', id)
        await bob('delete', `${id}`)

        await note.waitFor(note.isRefused)
        expect(await list(alice)).toEqual([])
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
        expect(
            (await list(alice)).find(({ id }) => id === grandchild)
        ).toMatchObject({ isPrivate: true })

        // Déplacée dans une page partagée, elle le devient
        await alice('put', `${id}/place`, { parentId: other, isPrivate: true })
        expect(await list(bob)).toHaveLength(4)
        expect((await getPage(id)).parentId).toBe(other)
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

    it('change l’icône', async () => {
        const id = await add(alice)
        await alice('put', `${id}/icone`, { icon: '👩‍👧' })

        expect(await list(bob)).toMatchObject([{ icon: '👩‍👧' }])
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
        await edit('Alice', id, (note) => note.write('Réserver le ferry'))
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
        await edit('Alice', shared, (note) => note.write('a'))
        await edit('Bob', shared, (note) => note.write('b'))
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
            await edit('Alice', own, (note) => note.addPhoto(photoId))

            expect((await alicePhotos('get', `${photoId}`)).status).toBe(200)
            expect((await bobPhotos('get', `${photoId}`)).status).toBe(404)

            // Aussi dans une page partagée : ce n'est plus un secret
            await edit('Alice', await add(alice), (note) =>
                note.addPhoto(photoId)
            )
            expect((await bobPhotos('get', `${photoId}`)).status).toBe(200)
        })

        it('ne dévoile pas une photo privée en la citant ailleurs', async () => {
            const photoId = await upload()
            const own = await add(alice, { isPrivate: true })
            await edit('Alice', own, (note) => note.addPhoto(photoId))

            await edit('Bob', await add(bob), (note) => note.addPhoto(photoId))

            expect((await bobPhotos('get', `${photoId}`)).status).toBe(404)
        })

        it('garde une photo retirée du texte tant que la page existe', async () => {
            const photoId = await upload()
            const id = await add(alice)
            await edit('Alice', id, (note) => note.addPhoto(photoId))
            await edit('Alice', id, ({ document, write }) => {
                document.getXmlFragment('content').delete(1, 1)
                return write('Sans')
            })
            expect((await getPage(id)).content).toEqual(write('Sans'))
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
