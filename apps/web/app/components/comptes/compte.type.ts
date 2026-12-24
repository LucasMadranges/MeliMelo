import type { Role } from '~/composables/me.type'

export interface Compte {
    id: string
    email: string
    firstName: string
    lastName: string
    role: Role
    invitedAt: string | null
    expiresAt: string | null
}
