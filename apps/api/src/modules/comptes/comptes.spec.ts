import { eq } from 'drizzle-orm'
import request from 'supertest'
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
    createTestApp,
    createTestUser,
    signInAs,
    type TestApp,
} from '../../../test/app'
import { db } from '../../database/database'
import { budgetTypes, user } from '../../database/schema'
import { MailService } from '../mail/mail.service'
import type { Compte } from './compte.type'

const DAY = 24 * 60 * 60 * 1000
const origin = 'http://localhost:3000'
const alex = { email: 'alex@test.fr', firstName: 'Alex', lastName: 'Martin' }

describe('comptes', () => {
    let app: TestApp
    const send = vi.fn<MailService['send']>()

    const signIn = async (email: string, password: string) => {
        const response = await request(app.getHttpServer())
            .post('/api/auth/sign-in/email')
            .set('Origin', origin)
            .send({ email, password })

        return { response, cookie: response.get('Set-Cookie') ?? [] }
    }

    const call = async (
        method: 'get' | 'post' | 'delete',
        path: string,
        cookie: string[],
        content?: object
    ) => {
        const response = await request(app.getHttpServer())
            [method](`/api/${path}`)
            .set('Cookie', cookie)
            .send(content)

        return { status: response.status, body: response.body as unknown }
    }

    const signInAdmin = async () =>
        (await signIn('camille@test.fr', 'motdepasse-test')).cookie

    // Mot de passe temporaire du dernier e-mail envoyé
    const getSentPassword = () =>
        /[\w]{4}-[\w]{4}-[\w]{4}/.exec(send.mock.lastCall![1].text)![0]

    const invite = async (admin: string[]) => {
        const { status, body } = await call('post', 'comptes', admin, alex)
        expect(status).toBe(201)

        return { compte: body as Compte, password: getSentPassword() }
    }

    const setInvitedAt = (date: Date) =>
        db
            .update(user)
            .set({ invitedAt: date })
            .where(eq(user.email, alex.email))

    beforeAll(async () => {
        app = await createTestApp()
        app.get(MailService).send = send
    })

    beforeEach(async () => {
        await db.delete(user)
        await createTestUser('Camille', 'admin')
        await createTestUser('Sacha')
        send.mockReset().mockResolvedValue()
    })

    afterAll(async () => {
        await app.close()
        await db.$client.end()
    })

    it("refuse tout sans connexion ou sans être l'administrateur", async () => {
        const { cookie } = await signIn('sacha@test.fr', 'motdepasse-test')
        const [camille] = await db
            .select({ id: user.id })
            .from(user)
            .where(eq(user.email, 'camille@test.fr'))

        for (const [session, status] of [
            [[], 401],
            [cookie, 403],
        ] as const) {
            const results = await Promise.all([
                call('get', 'comptes', [...session]),
                call('post', 'comptes', [...session], alex),
                call('post', `comptes/${camille.id}/invitation`, [...session]),
                call('delete', `comptes/${camille.id}`, [...session]),
            ])

            expect(results.map((result) => result.status)).toEqual(
                Array(4).fill(status)
            )
        }

        expect(await db.$count(user)).toBe(2)
        expect(send).not.toHaveBeenCalled()
    })

    it('ne laisse personne se nommer administrateur', async () => {
        const { cookie } = await signIn('sacha@test.fr', 'motdepasse-test')

        await request(app.getHttpServer())
            .post('/api/auth/update-user')
            .set({ Origin: origin, Cookie: cookie })
            .send({ role: 'admin' })

        expect((await call('get', 'comptes', cookie)).status).toBe(403)
    })

    it('liste les comptes sans information secrète', async () => {
        const admin = await signInAdmin()
        await invite(admin)
        const { body } = await call('get', 'comptes', admin)

        expect(body).toEqual([
            {
                id: expect.any(String) as string,
                email: 'alex@test.fr',
                firstName: 'Alex',
                lastName: 'Martin',
                role: 'member',
                photoId: null,
                invitedAt: expect.any(String) as string,
                expiresAt: expect.any(String) as string,
            },
            expect.objectContaining({
                firstName: 'Camille',
                role: 'admin',
                photoId: null,
                invitedAt: null,
                expiresAt: null,
            }),
            expect.objectContaining({ firstName: 'Sacha', invitedAt: null }),
        ])
    })

    it('envoie un mot de passe temporaire à la personne invitée', async () => {
        const { password } = await invite(await signInAdmin())

        expect(send).toHaveBeenCalledOnce()
        expect(send.mock.lastCall![0]).toBe('alex@test.fr')

        const { response, cookie } = await signIn('alex@test.fr', password)
        expect(response.status).toBe(200)
        expect((await call('get', 'me', cookie)).body).toMatchObject({
            firstName: 'Alex',
            role: 'member',
            mustChangePassword: true,
        })
    })

    it("bloque l'app tant que le mot de passe n'est pas changé", async () => {
        const { password } = await invite(await signInAdmin())
        const { cookie } = await signIn('alex@test.fr', password)

        expect((await call('get', 'budget/suivi', cookie)).status).toBe(403)

        const changed = await call('post', 'me/password', cookie, {
            password: 'mon-nouveau-mdp',
        })
        expect(changed.status).toBe(204)
        expect((await call('get', 'budget/suivi', cookie)).status).toBe(200)
        expect((await call('get', 'me', cookie)).body).toMatchObject({
            mustChangePassword: false,
        })

        expect((await signIn('alex@test.fr', password)).response.status).toBe(
            401
        )
        expect(
            (await signIn('alex@test.fr', 'mon-nouveau-mdp')).response.status
        ).toBe(200)
    })

    it('refuse un nouveau mot de passe trop court ou identique', async () => {
        const { password } = await invite(await signInAdmin())
        const { cookie } = await signIn('alex@test.fr', password)

        for (const value of ['court', password, undefined]) {
            const { status } = await call('post', 'me/password', cookie, {
                password: value,
            })
            expect(status).toBe(400)
        }
        expect((await call('get', 'budget/suivi', cookie)).status).toBe(403)
    })

    it('déconnecte les autres appareils au changement', async () => {
        const { password } = await invite(await signInAdmin())
        const first = await signIn('alex@test.fr', password)
        const second = await signIn('alex@test.fr', password)

        await call('post', 'me/password', first.cookie, {
            password: 'mon-nouveau-mdp',
        })

        expect((await call('get', 'me', first.cookie)).status).toBe(200)
        expect((await call('get', 'me', second.cookie)).status).toBe(401)
    })

    it('ne change pas le mot de passe sans invitation', async () => {
        const { cookie } = await signIn('sacha@test.fr', 'motdepasse-test')
        const { status } = await call('post', 'me/password', cookie, {
            password: 'mon-nouveau-mdp',
        })

        expect(status).toBe(403)
    })

    it('refuse un mot de passe temporaire de plus de 7 jours', async () => {
        const { password } = await invite(await signInAdmin())
        const { cookie } = await signIn('alex@test.fr', password)

        await setInvitedAt(new Date(Date.now() - 7 * DAY + 60_000))
        expect((await signIn('alex@test.fr', password)).response.status).toBe(
            200
        )

        await setInvitedAt(new Date(Date.now() - 7 * DAY - 60_000))
        const { response } = await signIn('alex@test.fr', password)
        expect(response.status).toBe(403)
        expect(response.body).toMatchObject({ code: 'INVITATION_EXPIRED' })

        const changed = await call('post', 'me/password', cookie, {
            password: 'mon-nouveau-mdp',
        })
        expect(changed).toMatchObject({
            status: 403,
            body: {
                message: 'Ton invitation a expiré, demande-en une nouvelle',
            },
        })
    })

    it('renvoie une invitation avec un nouveau mot de passe', async () => {
        const admin = await signInAdmin()
        const { compte, password } = await invite(admin)
        const { cookie } = await signIn('alex@test.fr', password)
        await setInvitedAt(new Date(Date.now() - 8 * DAY))

        const path = `comptes/${compte.id}/invitation`
        expect((await call('post', path, admin)).status).toBe(201)

        expect(getSentPassword()).not.toBe(password)
        expect((await call('get', 'me', cookie)).status).toBe(401)
        expect((await signIn('alex@test.fr', password)).response.status).toBe(
            401
        )
        expect(
            (await signIn('alex@test.fr', getSentPassword())).response.status
        ).toBe(200)
    })

    it('ne renvoie pas une invitation à un compte actif', async () => {
        const admin = await signInAdmin()
        const { body } = await call('get', 'comptes', admin)
        const sacha = (body as Compte[]).find(
            ({ firstName }) => firstName === 'Sacha'
        )!
        const path = `comptes/${sacha.id}/invitation`

        expect((await call('post', path, admin)).status).toBe(404)
        expect(send).not.toHaveBeenCalled()
        expect(
            (await signIn('sacha@test.fr', 'motdepasse-test')).response.status
        ).toBe(200)
    })

    it("ne garde rien si l'e-mail ne part pas", async () => {
        const admin = await signInAdmin()
        send.mockRejectedValue(new Error('SMTP coupé'))

        const { status, body } = await call('post', 'comptes', admin, alex)

        expect(status).toBe(502)
        expect(body).toMatchObject({
            message: "L'e-mail n'a pas pu être envoyé, réessaie plus tard",
        })
        expect(await db.$count(user)).toBe(2)
    })

    it('refuse un e-mail déjà utilisé, même en majuscules', async () => {
        const { status, body } = await call(
            'post',
            'comptes',
            await signInAdmin(),
            { ...alex, email: ' SACHA@test.fr ' }
        )

        expect(status).toBe(409)
        expect(body).toMatchObject({
            message: 'Un compte existe déjà avec cet e-mail',
        })
        expect(send).not.toHaveBeenCalled()
    })

    it('refuse une invitation incomplète', async () => {
        const admin = await signInAdmin()

        for (const body of [
            { ...alex, email: 'alex' },
            { ...alex, firstName: ' ' },
            { ...alex, lastName: undefined },
        ]) {
            expect((await call('post', 'comptes', admin, body)).status).toBe(
                400
            )
        }
    })

    it('supprime un compte avec son budget', async () => {
        const admin = await signInAdmin()
        const sacha = await signInAs(app, 'Sacha')
        const type = await sacha<{ id: number }>('post', 'types', {
            name: 'Courses',
            color: '#f47230',
        })
        await sacha('post', 'pochettes', {
            name: 'Courses',
            typeId: type.body.id,
            amount: 100,
        })
        const [{ id }] = await db
            .select({ id: user.id })
            .from(user)
            .where(eq(user.email, 'sacha@test.fr'))

        expect((await call('delete', `comptes/${id}`, admin)).status).toBe(204)
        expect(await db.$count(user)).toBe(1)
        expect(await db.$count(budgetTypes)).toBe(0)
        expect((await sacha('get', 'types')).status).toBe(401)
        expect((await call('delete', `comptes/${id}`, admin)).status).toBe(404)
    })

    it("n'autorise pas à supprimer son propre compte", async () => {
        const admin = await signInAdmin()
        const { body } = await call('get', 'me', admin)
        const { id } = body as { id: string }

        expect((await call('delete', `comptes/${id}`, admin)).status).toBe(403)
        expect(await db.$count(user)).toBe(2)
    })
})
