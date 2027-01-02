export interface EvenementFields {
    title: string
    // AAAA-MM-JJ, à l'heure de Paris
    start: string
    // Dernier jour, inclus
    end: string
    // Vides : toute la journée
    startTime: string | null
    endTime: string | null
    place: string | null
    notes: string | null
    // Minutes avant le début. -540 : le jour même à 9 h
    alert: number | null
}

export interface Evenement extends EvenementFields {
    isRecurring: boolean
}
