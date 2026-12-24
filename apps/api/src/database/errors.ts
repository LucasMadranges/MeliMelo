import { ConflictException } from '@nestjs/common'
import { DrizzleQueryError } from 'drizzle-orm'

const codes = {
    unique: '23505',
    foreignKey: '23503',
}

// À utiliser dans un .catch() : transforme l'erreur PostgreSQL en 409
export const conflictOn =
    (constraint: keyof typeof codes, message: string) =>
    (error: unknown): never => {
        const cause = error instanceof DrizzleQueryError ? error.cause : null

        if (cause && 'code' in cause && cause.code === codes[constraint]) {
            throw new ConflictException(message)
        }

        throw error
    }
