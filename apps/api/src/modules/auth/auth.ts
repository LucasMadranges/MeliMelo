import { betterAuth } from 'better-auth'
import { APIError } from 'better-auth/api'
import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { eq } from 'drizzle-orm'
import { db } from '../../database/database'
import { user } from '../../database/schema'
import { isInvitationExpired } from './invitation'

const DAY = 60 * 60 * 24

// Un mot de passe temporaire périmé ne permet plus de se connecter
async function refuseExpiredInvitation({ userId }: { userId: string }) {
    const [account] = await db
        .select({ invitedAt: user.invitedAt })
        .from(user)
        .where(eq(user.id, userId))

    if (isInvitationExpired(account?.invitedAt)) {
        throw new APIError('FORBIDDEN', {
            code: 'INVITATION_EXPIRED',
            message: "L'invitation a expiré",
        })
    }
}

export const auth = betterAuth({
    baseURL: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    trustedOrigins: (process.env.TRUSTED_ORIGINS ?? '')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    database: drizzleAdapter(db, { provider: 'pg' }),
    emailAndPassword: { enabled: true, disableSignUp: true },
    user: {
        additionalFields: {
            firstName: { type: 'string', required: true },
            lastName: { type: 'string', required: true },
            // input: false, sinon chacun pourrait se nommer administrateur
            role: { type: 'string', required: true, input: false },
            invitedAt: { type: 'date', required: false, input: false },
            photoId: { type: 'number', required: false, input: false },
        },
    },
    // Better Auth désactive cette protection quand NODE_ENV vaut test
    advanced: { disableOriginCheck: false },
    databaseHooks: {
        session: { create: { before: refuseExpiredInvitation } },
    },
    session: { expiresIn: 30 * DAY, updateAge: DAY },
})
