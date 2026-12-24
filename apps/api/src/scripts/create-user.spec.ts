import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { db } from '../database/database'
import { user } from '../database/schema'
import { auth } from '../modules/auth/auth'
import { createUser, validators } from './create-user'

const bob = {
    email: 'bob@test.fr',
    firstName: 'Bob',
    lastName: 'Martin',
    password: 'motdepasse-test',
}

const signIn = () =>
    auth.api.signInEmail({
        body: { email: bob.email, password: bob.password },
    })

describe('createUser', () => {
    beforeEach(() => db.delete(user))

    afterAll(() => db.$client.end())

    it('crée un compte qui peut se connecter', async () => {
        await createUser(bob)

        expect((await signIn()).user).toMatchObject({
            name: 'Bob Martin',
            firstName: 'Bob',
            lastName: 'Martin',
            role: 'admin',
        })
    })

    it('refuse un e-mail déjà utilisé', async () => {
        await createUser(bob)

        await expect(
            createUser({
                ...bob,
                firstName: 'Autre',
                password: 'autre-motdepasse',
            })
        ).rejects.toThrow('Un compte existe déjà avec cet e-mail')

        expect((await signIn()).user.name).toBe('Bob Martin')
    })
})

describe('validators', () => {
    it.each(['', 'bob', 'bob@test', 'bob @test.fr'])(
        "refuse l'e-mail « %s »",
        (email) => {
            expect(validators.email(email)).toBe("Cet e-mail n'est pas valide")
        }
    )

    it('refuse un prénom ou un nom vide', () => {
        expect(validators.required('')).toBe('Ce champ est obligatoire')
    })

    it('refuse un mot de passe de moins de 8 caractères', () => {
        expect(validators.password('court')).toBe(
            'Le mot de passe doit faire au moins 8 caractères'
        )
    })

    it('accepte des valeurs correctes', () => {
        expect(validators.email(bob.email)).toBeUndefined()
        expect(validators.required(bob.firstName)).toBeUndefined()
        expect(validators.password(bob.password)).toBeUndefined()
    })
})
