import type { IngredientUnit } from './recettes.type'

export type Place = 'frigo' | 'congelateur' | 'placards'

export interface Owned {
    // Vide quand on sait seulement qu'il y en a
    quantity: number | null
    unit: IngredientUnit
    place: Place
}

export interface Stock extends Owned {
    id: number
    name: string
    expiresOn: string | null
}

export interface ScannedProduct {
    code: string
    name: string
    quantity: number | null
    unit: IngredientUnit
}

// Ce que la cuisine d'un plat retire de Frigo
export interface Usage {
    name: string
    used: { quantity: number; unit: IngredientUnit }
    left: { quantity: number; unit: IngredientUnit } | null
}
