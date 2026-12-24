export type Role = 'admin' | 'member'

export interface Me {
    id: string
    email: string
    firstName: string
    lastName: string
    role: Role
    mustChangePassword: boolean
}
