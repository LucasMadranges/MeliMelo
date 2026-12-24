import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import type { Server } from 'node:http'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { AppModule } from '../../app.module'
import { db } from '../../database/database'
import { session, user } from '../../database/schema'
import { createAuth } from '../auth/auth'

const email = 'alice@test.fr'
const password = 'motdepasse-test'
const origin = 'http://localhost:3000'

describe('me', () => {
    let app: INestApplication<Server>

    const post = (path: string, body: object, headers = {}) =>
        request(app.getHttpServer())
            .post(`/api/auth/${path}`)
            .set({ Origin: origin, ...headers })
            .send(body)

    const getMe = (cookie: string[] = []) =>
        request(app.getHttpServer()).get('/api/me').set('Cookie', cookie)

    const signIn = async () => {
        const response = await post('sign-in/email', { email, password })

        return response.get('Set-Cookie') ?? []
    }

    beforeAll(async () => {
        const module = await Test.createTestingModule({
            imports: [AppModule],
        }).compile()

        app = module.createNestApplication({ bodyParser: false })
        app.setGlobalPrefix('api')
        await app.init()

        await db.delete(user)
        await createAuth(false).api.signUpEmail({
            body: {
                email,
                password,
                name: 'Alice Durand',
                firstName: 'Alice',
                lastName: 'Durand',
            },
        })
    })

    afterAll(async () => {
        await app.close()
        await db.$client.end()
    })

    it('refuse /api/me sans connexion', async () => {
        const response = await getMe()

        expect(response.status).toBe(401)
    })

    it('refuse un mauvais mot de passe', async () => {
        const response = await post('sign-in/email', {
            email,
            password: 'mauvais-mot-de-passe',
        })

        expect(response.status).toBe(401)
        expect(response.body).toMatchObject({
            code: 'INVALID_EMAIL_OR_PASSWORD',
        })
    })

    it("refuse l'inscription", async () => {
        const response = await post('sign-up/email', {
            email: 'intrus@test.fr',
            password,
            name: 'Intrus',
        })

        expect(response.status).toBe(400)
        expect(response.body).toMatchObject({
            code: 'EMAIL_PASSWORD_SIGN_UP_DISABLED',
        })
        expect(await db.$count(user)).toBe(1)
    })

    it('refuse une origine inconnue', async () => {
        const response = await post(
            'sign-in/email',
            { email, password },
            { Origin: 'http://evil.test', Cookie: 'a=b' }
        )

        expect(response.status).toBe(403)
    })

    it('accepte une origine de TRUSTED_ORIGINS', async () => {
        const response = await post(
            'sign-in/email',
            { email, password },
            { Origin: 'http://192.168.1.10:3000', Cookie: 'a=b' }
        )

        expect(response.status).toBe(200)
    })

    it('renvoie la personne connectée', async () => {
        const response = await getMe(await signIn())

        expect(response.status).toBe(200)
        expect(response.body).toEqual({
            id: expect.any(String) as string,
            firstName: 'Alice',
            lastName: 'Durand',
        })
    })

    it('refuse après la déconnexion', async () => {
        const cookie = await signIn()
        const signOut = await post('sign-out', {}, { Cookie: cookie })

        expect(signOut.status).toBe(200)
        expect((await getMe(cookie)).status).toBe(401)
    })

    it('refuse une session supprimée en base', async () => {
        const cookie = await signIn()
        await db.delete(session)

        expect((await getMe(cookie)).status).toBe(401)
    })
})
