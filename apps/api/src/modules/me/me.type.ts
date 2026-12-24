import type { Role } from '../comptes/compte.type'

export interface Me {
    id: string
    email: string
    firstName: string
    lastName: string
    role: Role
    mustChangePassword: boolean
}
