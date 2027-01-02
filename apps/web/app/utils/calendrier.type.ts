export type IcloudStatus = 'ok' | 'absent' | 'refuse' | 'indisponible'

export interface EvenementFields {
    title: string
    start: string
    // Dernier jour, inclus
    end: string
    // Vides : toute la journée
    startTime: string | null
    endTime: string | null
    place: string | null
    notes: string | null
    // Minutes avant le début
    alert: number | null
}

export interface Evenement extends EvenementFields {
    calendrierId: number
    url: string
    etag: string
    isRecurring: boolean
}

// Vient d'une autre page de l'app
export interface Autre {
    kind: 'anniversaire' | 'chat' | 'repas'
    title: string
    details: string | null
    date: string
    time: string | null
    path: string
}

export interface Calendrier {
    id: number
    name: string
    color: string
    isReadOnly: boolean
    isShared: boolean
    isShown: boolean
}

export interface CalendrierPage {
    icloud: IcloudStatus
    evenements: Evenement[]
    autres: Autre[]
    calendriers: Calendrier[]
}

export interface CompteIcloud {
    id: string
    firstName: string
    photoId: number | null
    isLinked: boolean
}

export interface Reglages {
    appleId: string | null
    icloud: IcloudStatus
    calendriers: Calendrier[]
    autres: { anniversaires: boolean; chats: boolean; repas: boolean }
    comptes: CompteIcloud[]
}

export interface Partage {
    isOwner: boolean
    people: { name: string; accepted: boolean }[]
}

// Un événement ou un élément de l'app, sur un jour précis
export type DayItem =
    | { type: 'evenement'; time: string | null; evenement: Evenement }
    | { type: 'autre'; time: string | null; autre: Autre }
