import { hashPassword } from 'better-auth/crypto'
import { randomUUID } from 'node:crypto'
import type { db } from '../../database/database'
import { conflictOn } from '../../database/errors'
import { account, user } from '../../database/schema'
import type { Role } from './compte.type'

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

export interface NewUser {
    email: string
    firstName: string
    lastName: string
    password: string
    role: Role
    invitedAt?: Date
}

// L'inscription est fermée : les comptes sont ajoutés directement en base,
// au format attendu par Better Auth
export async function insertUser(
    transaction: Transaction,
    { password, email, ...person }: NewUser
): Promise<string> {
    const id = randomUUID()

    await transaction
        .insert(user)
        .values({
            ...person,
            id,
            email: email.toLowerCase(),
            name: `${person.firstName} ${person.lastName}`,
        })
        .catch(conflictOn('unique', 'Un compte existe déjà avec cet e-mail'))

    await transaction.insert(account).values({
        id: randomUUID(),
        accountId: id,
        providerId: 'credential',
        userId: id,
        password: await hashPassword(password),
    })

    return id
}
