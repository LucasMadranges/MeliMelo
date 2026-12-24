import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { APIError } from 'better-auth/api'
import { db } from '../database/database'
import { createAuth } from '../modules/auth/auth'

interface NewUser {
    email: string
    firstName: string
    lastName: string
    password: string
}

type Validator = (value: string) => string | undefined

export const validators = {
    email: (value: string) =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
            ? undefined
            : "Cet e-mail n'est pas valide",
    required: (value: string) =>
        value ? undefined : 'Ce champ est obligatoire',
    password: (value: string) =>
        value.length >= 8
            ? undefined
            : 'Le mot de passe doit faire au moins 8 caractères',
}

export async function createUser({
    email,
    firstName,
    lastName,
    password,
}: NewUser): Promise<void> {
    try {
        await createAuth(false).api.signUpEmail({
            body: {
                email,
                password,
                name: `${firstName} ${lastName}`,
                firstName,
                lastName,
            },
        })
    } catch (error) {
        if (
            error instanceof APIError &&
            error.body?.code?.startsWith('USER_ALREADY_EXISTS')
        ) {
            throw new Error('Un compte existe déjà avec cet e-mail')
        }

        throw error
    }
}

async function main() {
    let hidden = false

    const terminal = createInterface({
        input: process.stdin,
        output: new Writable({
            write(chunk: Buffer, _encoding, callback) {
                if (!hidden) process.stdout.write(chunk)
                callback()
            },
        }),
        terminal: true,
    })

    terminal.on('SIGINT', () => {
        console.log('\nCréation annulée')
        process.exit(130)
    })

    const ask = async (label: string, validate: Validator) => {
        while (true) {
            const value = (await terminal.question(`${label} : `)).trim()
            const error = validate(value)

            if (!error) return value
            console.log(error)
        }
    }

    const askPassword = async (label: string) => {
        const answer = terminal.question(`${label} : `)
        hidden = true
        const value = await answer
        hidden = false
        console.log()

        return value
    }

    const askNewPassword = async () => {
        while (true) {
            const password = await askPassword('Mot de passe')
            const error = validators.password(password)

            if (error) {
                console.log(error)
            } else if (
                password === (await askPassword('Confirme le mot de passe'))
            ) {
                return password
            } else {
                console.log('Les mots de passe sont différents')
            }
        }
    }

    try {
        const email = await ask('E-mail', validators.email)
        const firstName = await ask('Prénom', validators.required)
        const lastName = await ask('Nom', validators.required)
        const password = await askNewPassword()

        await createUser({ email, firstName, lastName, password })
        console.log(`Compte créé pour ${firstName} ${lastName}`)
    } catch (error) {
        console.error(error instanceof Error ? error.message : error)
        process.exitCode = 1
    } finally {
        terminal.close()
        await db.$client.end()
    }
}

if (require.main === module) {
    void main()
}
