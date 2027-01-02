export type Espace = 'partage' | 'prive'

// Page telle qu'elle apparaît dans les listes
export interface NotePage {
    id: number
    parentId: number | null
    title: string
    // Émoji
    icon: string | null
    isPrivate: boolean
    updatedAt: string
    // Prénom, vide si le compte a été supprimé
    updatedBy: string | null
}

// Note que l'on a modifiée soi-même
export interface RecentNote {
    id: number
    title: string
    icon: string | null
    isPrivate: boolean
    editedAt: string
}

export interface NoteResult {
    id: number
    title: string
    icon: string | null
    isPrivate: boolean
    extract: string | null
}
