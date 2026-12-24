export interface BudgetType {
    id: number
    name: string
    color: string
}

export interface Parametres {
    monthStartDay: number
    currentMonth: string
}

export interface Revenu {
    id: number
    name: string
    amount: number
    day: number
}

export interface ChargeFixe {
    id: number
    name: string
    amount: number
    typeId: number
    day: number
    month: number | null
    date: string
    status: 'a-venir' | 'passee'
}

export interface Epargne {
    id: number
    name: string
    goal: number | null
    amount: number
    day: number
    saved: number
}

export interface Pochette {
    id: number
    name: string
    amount: number
    typeId: number
}

export type TransactionKind = 'depense' | 'revenu' | 'epargne'

export interface Transaction {
    id: number
    kind: TransactionKind
    name: string
    amount: number
    date: string
    typeId: number | null
    epargneId: number | null
    recurring: boolean
}

export interface TypeTotal extends BudgetType {
    total: number
}

export interface PochetteUsage {
    id: number
    name: string
    color: string
    amount: number
    spent: number
    remaining: number
}

export interface Suivi {
    period: { month: string; start: string; end: string }
    date: string
    restantDate: number
    restantPrevu: number
    pochettes: PochetteUsage[]
    types: TypeTotal[]
    epargnes: Pick<Epargne, 'id' | 'name' | 'goal' | 'saved'>[]
}
