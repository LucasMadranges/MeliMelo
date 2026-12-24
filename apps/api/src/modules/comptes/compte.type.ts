export type Role = 'admin' | 'member'

export interface Compte {
    id: string
    email: string
    firstName: string
    lastName: string
    role: Role
    invitedAt: Date | null
    expiresAt: Date | null
}
