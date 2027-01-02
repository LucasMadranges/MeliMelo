export type MedicamentUnit =
    | 'comprime'
    | 'gelule'
    | 'sachet'
    | 'ampoule'
    | 'dose'
    | 'flacon'
    | 'tube'
    | 'piece'

export type Usage =
    | 'douleur'
    | 'rhume'
    | 'allergie'
    | 'peau'
    | 'digestion'
    | 'premiers-soins'
    | 'autre'

export interface Boite {
    id: number
    // Vide quand on sait seulement qu'il y en a
    quantity: number | null
    expiresOn: string | null
}

export interface Medicament {
    id: number
    name: string
    unit: MedicamentUnit
    usages: Usage[]
    // À reprendre quand il en reste autant ou moins
    threshold: number | null
    notes: string | null
    photoId: number | null
    isLow: boolean
    // Dans la liste de courses
    isOrdered: boolean
    // La date la plus proche en premier
    boites: Boite[]
}

// Ce que contient le code carré d'une boîte
export interface BoiteCode {
    code: string
    expiresOn: string | null
}

export interface ScannedBoite extends BoiteCode {
    // Vide si la fiche n'existe pas encore
    medicamentId: number | null
    // Vide si la base publique ne le connaît pas
    name: string
    quantity: number | null
    unit: MedicamentUnit
}
