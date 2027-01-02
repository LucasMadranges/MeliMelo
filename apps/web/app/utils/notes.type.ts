import type { JSONContent } from '@tiptap/vue-3'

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

export interface NoteDetail extends NotePage {
    content: JSONContent
    // Augmente à chaque enregistrement
    version: number
}

export interface NoteDraft {
    title: string
    content: JSONContent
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
