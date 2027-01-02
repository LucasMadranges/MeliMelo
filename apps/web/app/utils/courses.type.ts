import type { Owned, Place } from './frigo.type'
import type { IngredientUnit, Moment, PlatIngredient } from './recettes.type'

export type Rayon =
    | 'fruits-legumes'
    | 'frais'
    | 'viandes-poissons'
    | 'epicerie'
    | 'boulangerie'
    | 'surgeles'
    | 'boissons'
    | 'maison'
    | 'pharmacie'
    | 'animaux'
    | 'autre'

export interface Article {
    id: number
    name: string
    quantity: number | null
    unit: IngredientUnit
    rayon: Rayon
    // Dans le panier
    checked: boolean
}

export interface KnownIngredient {
    name: string
    // Vide tant que personne ne l'a choisi
    rayon: Rayon | null
    place: Place | null
}

// Ingrédient des plats prévus, comparé à ce qu'il y a dans Frigo
export interface NeededIngredient extends PlatIngredient {
    isMissing: boolean
    stock: Owned[]
}

export interface RepasPrevu {
    id: number
    date: string
    moment: Moment
    servings: number
    name: string
    photoId: number | null
    // Déjà mis dans la liste de courses
    added: boolean
}
