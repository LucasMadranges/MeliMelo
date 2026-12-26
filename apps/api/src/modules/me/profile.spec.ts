import { eq } from 'drizzle-orm'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
    createTestApp,
    createTestUser,
    signInAs,
    type Api,
    type TestApp,
} from '../../../test/app'
import { db } from '../../database/database'
import { photos, user } from '../../database/schema'
import type { Me } from './me.type'

const password = 'motdepasse-test'
const alice = {
    firstName: 'Alice',
    lastName: 'Durand',
    email: 'alice@test.fr',
    photoId: null as number | null,
}

describe('mon compte', () => {
    let app: TestApp
    let api: Api

    const signIn = async (email: string, withPassword = password) => {
        const { status } = await request(app.getHttpServer())
            .post('/api/auth/sign-in/email')
            .set('Origin', 'http://localhost:3000')
            .send({ email, password: withPassword })

        return status
    }

    const getMe = async () => (await api<Me>('get', '')).body

    const addPhoto = async (createdAt = new Date()) => {
        const [{ id }] = await db
            .insert(photos)
            .values({ createdAt })
            .returning({ id: photos.id })

        return id
    }

    beforeAll(async () => {
        app = await createTestApp()
    })

    beforeEach(async () => {
        await db.delete(user)
        await db.delete(photos)
        await createTestUser('Alice')
        await createTestUser('Bob')
        api = await signInAs(app, 'Alice', 'me')
    })

    afterAll(async () => {
        await app.close()
        await db.$client.end()
    })

    it('refuse sans connexion', async () => {
        const server = app.getHttpServer()

        expect((await request(server).put('/api/me').send(alice)).status).toBe(
            401
        )
        expect(
            (await request(server).put('/api/me/password').send({})).status
        ).toBe(401)
    })

    it('modifie le prénom, le nom et la photo', async () => {
        const photoId = await addPhoto()
        const { status, body } = await api<Me>('put', '', {
            ...alice,
            firstName: ' Alicia ',
            lastName: 'Martin',
            photoId,
        })

        expect(status).toBe(200)
        expect(body).toMatchObject({
            firstName: 'Alicia',
            lastName: 'Martin',
            photoId,
        })
        expect(await getMe()).toEqual(body)

        const [saved] = await db
            .select({ name: user.name })
            .from(user)
            .where(eq(user.email, alice.email))
        expect(saved.name).toBe('Alicia Martin')
    })

    it('ne touche pas au compte des autres ni au rôle', async () => {
        await api('put', '', { ...alice, firstName: 'Alicia', role: 'admin' })

        expect((await getMe()).role).toBe('member')
        expect(await db.$count(user, eq(user.firstName, 'Bob'))).toBe(1)
    })

    it('demande le mot de passe actuel pour changer d’e-mail', async () => {
        const email = 'nouvelle@test.fr'

        for (const currentPassword of [undefined, '', 'mauvais']) {
            const response = await api('put', '', {
                ...alice,
                email,
                currentPassword,
            })

            expect(response.status).toBe(400)
            expect(response.body).toMatchObject({
                message: "Le mot de passe actuel n'est pas bon",
            })
        }
        expect((await getMe()).email).toBe(alice.email)

        const { status } = await api('put', '', {
            ...alice,
            email: ' Nouvelle@test.fr ',
            currentPassword: password,
        })

        expect(status).toBe(200)
        expect((await getMe()).email).toBe(email)
        expect(await signIn(email)).toBe(200)
        expect(await signIn(alice.email)).toBe(401)
    })

    it('ne demande rien si seules les majuscules changent', async () => {
        const { status } = await api('put', '', {
            ...alice,
            email: 'ALICE@test.fr',
        })

        expect(status).toBe(200)
        expect((await getMe()).email).toBe(alice.email)
    })

    it('refuse un e-mail déjà pris ou des champs incomplets', async () => {
        const taken = await api('put', '', {
            ...alice,
            email: 'bob@test.fr',
            currentPassword: password,
        })
        expect(taken.status).toBe(409)
        expect(taken.body).toMatchObject({
            message: 'Un compte existe déjà avec cet e-mail',
        })

        const missing = await api('put', '', { ...alice, photoId: 999999 })
        expect(missing.status).toBe(409)
        expect(missing.body).toMatchObject({ message: 'Photo introuvable' })

        for (const body of [
            { ...alice, firstName: ' ' },
            { ...alice, lastName: undefined },
            { ...alice, email: 'alice' },
        ]) {
            expect((await api('put', '', body)).status).toBe(400)
        }
    })

    it('garde la photo de profil utilisée et efface l’ancienne', async () => {
        const old = new Date('2020-01-01')
        const [first, second] = [await addPhoto(old), await addPhoto(old)]
        const list = async () =>
            (await db.select({ id: photos.id }).from(photos)).map(
                ({ id }) => id
            )

        await api('put', '', { ...alice, photoId: first })
        expect(await list()).toEqual([first])
        expect(second).not.toBe(first)

        await api('put', '', alice)
        expect(await list()).toEqual([])
    })

    it('modifie le mot de passe et déconnecte les autres appareils', async () => {
        const otherDevice = await signInAs(app, 'Alice', 'me')
        const bob = await signInAs(app, 'Bob', 'me')
        const change = (currentPassword: string, newPassword: string) =>
            api('put', 'password', { currentPassword, password: newPassword })

        expect((await change('mauvais', 'nouveau-secret')).status).toBe(400)
        expect((await change(password, 'court')).status).toBe(400)
        expect((await otherDevice('get', '')).status).toBe(200)

        expect((await change(password, 'nouveau-secret')).status).toBe(204)
        expect((await api('get', '')).status).toBe(200)
        expect((await otherDevice('get', '')).status).toBe(401)
        expect((await bob('get', '')).status).toBe(200)
        expect(await signIn(alice.email)).toBe(401)
        expect(await signIn(alice.email, 'nouveau-secret')).toBe(200)
    })

    it('reste bloqué avec un mot de passe temporaire', async () => {
        await db
            .update(user)
            .set({ invitedAt: new Date() })
            .where(eq(user.email, alice.email))

        expect((await api('put', '', alice)).status).toBe(403)
        expect(
            (
                await api('put', 'password', {
                    currentPassword: password,
                    password: 'nouveau-secret',
                })
            ).status
        ).toBe(403)
    })
})
