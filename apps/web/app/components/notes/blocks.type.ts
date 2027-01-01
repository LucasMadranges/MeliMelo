import {
    FileText,
    Heading1,
    Heading2,
    Image as ImageIcon,
    Info,
    Link,
    List,
    ListChecks,
    ListOrdered,
    Minus,
    Quote,
    Table,
} from '@lucide/vue'
import type { Component } from 'vue'

export type BlockType =
    | 'title'
    | 'subtitle'
    | 'list'
    | 'numbers'
    | 'tasks'
    | 'table'
    | 'photo'
    | 'box'
    | 'quote'
    | 'line'
    | 'subPage'
    | 'link'

export const blocks: { type: BlockType; label: string; icon: Component }[] = [
    { type: 'title', label: 'Titre', icon: Heading1 },
    { type: 'subtitle', label: 'Sous-titre', icon: Heading2 },
    { type: 'list', label: 'Liste à puces', icon: List },
    { type: 'numbers', label: 'Liste numérotée', icon: ListOrdered },
    { type: 'tasks', label: 'Cases à cocher', icon: ListChecks },
    { type: 'table', label: 'Tableau', icon: Table },
    { type: 'photo', label: 'Photo', icon: ImageIcon },
    { type: 'box', label: 'Encadré', icon: Info },
    { type: 'quote', label: 'Citation', icon: Quote },
    { type: 'line', label: 'Séparateur', icon: Minus },
    { type: 'subPage', label: 'Sous-page', icon: FileText },
    { type: 'link', label: 'Lien', icon: Link },
]
