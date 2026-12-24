export interface Chat {
    id: number
    name: string
    birthDate: string
    sex: 'femelle' | 'male'
    sterilized: boolean
    breed: string | null
    idealWeight: number | null
    chip: string | null
    vet: string | null
    photoId: number | null
}

export interface Pesee {
    id: number
    date: string
    weight: number
}

export type SoinKind = 'vaccin' | 'vermifuge' | 'antipuces' | 'autre'

export interface Soin {
    id: number
    kind: SoinKind
    name: string
    date: string
    repeatMonths: number | null
    done: boolean
}

export interface RendezVous {
    id: number
    reason: string
    date: string
    time: string
    vet: string | null
    address: string | null
    notes: string | null
}

export type ProduitKind = 'croquettes' | 'patee' | 'friandise'

export interface Produit {
    id: number
    kind: ProduitKind
    name: string
    details: string | null
    quantity: string | null
    status: 'actuel' | 'a-eviter'
    photoId: number | null
}
