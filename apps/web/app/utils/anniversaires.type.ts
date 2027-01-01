export type Groupe = 'famille' | 'amis' | 'travail' | 'autres'

export interface Personne {
    id: number
    name: string
    day: number
    month: number
    // Vide quand on ne connaît pas l'âge
    year: number | null
    groupe: Groupe
    // Compte de cette personne dans l'app
    userId: string | null
    notes: string | null
    photoId: number | null
    // Date du prochain anniversaire
    next: string
}

export interface Idee {
    id: number
    text: string
    details: string | null
    // Notée par la personne elle-même
    isWish: boolean
    // Année de l'anniversaire pour lequel le cadeau est acheté
    boughtFor: number | null
    isOffered: boolean
}

export interface CompteLie {
    id: string
    firstName: string
}
