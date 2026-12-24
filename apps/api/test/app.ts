import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import type { Server } from 'node:http'
import request from 'supertest'
import { AppModule } from '../src/app.module'
import { createAuth } from '../src/modules/auth/auth'

export type TestApp = INestApplication<Server>

const password = 'motdepasse-test'

export async function createTestApp(): Promise<TestApp> {
    const module = await Test.createTestingModule({
        imports: [AppModule],
    }).compile()
    const app: TestApp = module.createNestApplication({ bodyParser: false })

    app.setGlobalPrefix('api')
    await app.init()

    return app
}

export async function createTestUser(firstName: string): Promise<void> {
    await createAuth(false).api.signUpEmail({
        body: {
            email: `${firstName.toLowerCase()}@test.fr`,
            password,
            name: `${firstName} Durand`,
            firstName,
            lastName: 'Durand',
        },
    })
}

// Renvoie une fonction qui appelle /api/budget avec la session de la personne
export async function signInAs(app: TestApp, firstName: string) {
    const signIn = await request(app.getHttpServer())
        .post('/api/auth/sign-in/email')
        .set('Origin', 'http://localhost:3000')
        .send({ email: `${firstName.toLowerCase()}@test.fr`, password })
    const cookie = signIn.get('Set-Cookie') ?? []

    return async <T = unknown>(
        method: 'get' | 'post' | 'put' | 'delete',
        path: string,
        body?: object
    ) => {
        const response = await request(app.getHttpServer())
            [method](`/api/budget/${path}`)
            .set('Cookie', cookie)
            .send(body)

        return { status: response.status, body: response.body as T }
    }
}

export type Api = Awaited<ReturnType<typeof signInAs>>
