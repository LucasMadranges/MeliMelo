export type PlatCategory = 'entree' | 'plat' | 'dessert'

export type Moment = 'midi' | 'soir'

export type IngredientUnit =
    | 'piece'
    | 'g'
    | 'kg'
    | 'ml'
    | 'cl'
    | 'l'
    | 'cuillere-soupe'
    | 'cuillere-cafe'
    | 'pincee'

export interface PlatIngredient {
    name: string
    // Vide pour « à volonté »
    quantity: number | null
    unit: IngredientUnit
}

export interface Plat {
    id: number
    name: string
    category: PlatCategory
    servings: number
    prepMinutes: number | null
    cookMinutes: number | null
    favorite: boolean
    photoId: number | null
    ingredients: PlatIngredient[]
    etapes: string[]
}

export interface Repas {
    id: number
    date: string
    moment: Moment
    platId: number
    servings: number
}

export type PlatFilter = 'tous' | 'favoris' | PlatCategory
