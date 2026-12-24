import { betterAuth } from 'better-auth'
import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { db } from '../../database/database'

const DAY = 60 * 60 * 24

export const createAuth = (disableSignUp: boolean) =>
    betterAuth({
        baseURL: process.env.BETTER_AUTH_URL,
        secret: process.env.BETTER_AUTH_SECRET,
        trustedOrigins: (process.env.TRUSTED_ORIGINS ?? '')
            .split(',')
            .map((origin) => origin.trim())
            .filter(Boolean),
        database: drizzleAdapter(db, { provider: 'pg' }),
        emailAndPassword: { enabled: true, disableSignUp },
        user: {
            additionalFields: {
                firstName: { type: 'string', required: true },
                lastName: { type: 'string', required: true },
            },
        },
        // Better Auth désactive cette protection quand NODE_ENV vaut test
        advanced: { disableOriginCheck: false },
        session: { expiresIn: 30 * DAY, updateAge: DAY },
    })

export const auth = createAuth(true)
