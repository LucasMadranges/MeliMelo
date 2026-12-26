export type Zone = 'jambes' | 'bras' | 'ventre' | 'corps' | 'souffle'
export type Unit = 'repetitions' | 'secondes'
export type ActiviteKind = 'course' | 'velo' | 'renfo'

export interface ParametresFitness {
    weight: number | null
    rest: number
}

export interface Exercice {
    id: number
    name: string
    zone: Zone
    drawing: string
    met: number
    custom: boolean
}

export interface ProgrammeExercice {
    exerciceId: number
    name: string
    zone: Zone
    drawing: string
    met: number
    unit: Unit
    quantity: number
}

export interface Programme {
    id: number
    name: string
    rounds: number
    exercices: ProgrammeExercice[]
}

export interface Activite {
    id: number
    kind: ActiviteKind
    name: string
    date: string
    duration: number
    distance: number | null
    calories: number | null
}
