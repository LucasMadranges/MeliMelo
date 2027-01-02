import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import type { Server } from 'node:http'
import request from 'supertest'
import { AppModule } from '../src/app.module'
import { db } from '../src/database/database'
import type { Role } from '../src/modules/comptes/compte.type'
import { insertUser } from '../src/modules/comptes/insert-user'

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

export async function createTestUser(
    firstName: string,
    role: Role = 'member'
): Promise<void> {
    await db.transaction((transaction) =>
        insertUser(transaction, {
            email: `${firstName.toLowerCase()}@test.fr`,
            password,
            firstName,
            lastName: 'Durand',
            role,
        })
    )
}

export async function getCookie(
    app: TestApp,
    firstName: string
): Promise<string[]> {
    const signIn = await request(app.getHttpServer())
        .post('/api/auth/sign-in/email')
        .set('Origin', 'http://localhost:3000')
        .send({ email: `${firstName.toLowerCase()}@test.fr`, password })

    return signIn.get('Set-Cookie') ?? []
}

// Renvoie une fonction qui appelle l'API d'un module avec la session de la personne
export async function signInAs(
    app: TestApp,
    firstName: string,
    module = 'budget'
) {
    const cookie = await getCookie(app, firstName)

    return async <T = unknown>(
        method: 'get' | 'post' | 'put' | 'delete',
        path: string,
        body?: object
    ) => {
        const response = await request(app.getHttpServer())
            [method](`/api/${module}/${path}`)
            .set('Cookie', cookie)
            .send(body)

        return { status: response.status, body: response.body as T }
    }
}

export type Api = Awaited<ReturnType<typeof signInAs>>
