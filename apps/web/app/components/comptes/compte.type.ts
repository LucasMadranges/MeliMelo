import type { Role } from '~/composables/me.type'

export interface Compte {
    id: string
    email: string
    firstName: string
    lastName: string
    role: Role
    photoId: number | null
    invitedAt: string | null
    expiresAt: string | null
}
