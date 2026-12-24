import { createInterface } from 'node:readline/promises'
import { APIError } from 'better-auth/api'
import { db } from '../database/database'
import { createAuth } from '../modules/auth/auth'

const errors: Record<string, string> = {
    USER_ALREADY_EXISTS: 'Un compte existe déjà avec cet e-mail',
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
        'Un compte existe déjà avec cet e-mail',
    PASSWORD_TOO_SHORT: 'Le mot de passe doit faire au moins 8 caractères',
}

export async function createUser(
    email: string,
    name: string,
    password: string
): Promise<void> {
    try {
        await createAuth(false).api.signUpEmail({
            body: { email, name, password },
        })
    } catch (error) {
        const code = error instanceof APIError ? error.body?.code : undefined

        throw code && errors[code] ? new Error(errors[code]) : error
    }
}

async function main() {
    const terminal = createInterface({
        input: process.stdin,
        output: process.stdout,
    })

    try {
        const email = await terminal.question('E-mail : ')
        const name = await terminal.question('Nom : ')
        const password = await terminal.question('Mot de passe : ')

        await createUser(email, name, password)
        console.log(`Compte créé pour ${name}`)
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
