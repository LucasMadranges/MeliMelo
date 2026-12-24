import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { db } from '../database/database'
import { user } from '../database/schema'
import { auth } from '../modules/auth/auth'
import { createUser } from './create-user'

const email = 'bob@test.fr'
const password = 'motdepasse-test'

describe('createUser', () => {
    beforeEach(() => db.delete(user))

    afterAll(() => db.$client.end())

    it('crée un compte qui peut se connecter', async () => {
        await createUser(email, 'Bob', password)

        const result = await auth.api.signInEmail({ body: { email, password } })

        expect(result.user.name).toBe('Bob')
    })

    it('refuse un e-mail déjà utilisé', async () => {
        await createUser(email, 'Bob', password)

        await expect(
            createUser(email, 'Autre', 'autre-motdepasse')
        ).rejects.toThrow('Un compte existe déjà avec cet e-mail')

        const result = await auth.api.signInEmail({ body: { email, password } })

        expect(result.user.name).toBe('Bob')
    })

    it('refuse un mot de passe de moins de 8 caractères', async () => {
        await expect(createUser(email, 'Bob', 'court')).rejects.toThrow(
            'Le mot de passe doit faire au moins 8 caractères'
        )

        expect(await db.$count(user)).toBe(0)
    })
})
