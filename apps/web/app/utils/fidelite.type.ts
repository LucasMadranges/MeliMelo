export type CarteFormat =
    | 'QRCode'
    | 'Aztec'
    | 'PDF417'
    | 'DataMatrix'
    | 'Code128'
    | 'Code39'
    | 'Code93'
    | 'ITF'
    | 'EAN13'
    | 'EAN8'
    | 'UPCE'
    | 'Codabar'

export type CarteColor =
    'lagon' | 'ambre' | 'rouge' | 'bleu' | 'violet' | 'rose' | 'vert' | 'encre'

export interface CarteCode {
    code: string
    format: CarteFormat
}

export interface Carte extends CarteCode {
    id: number
    name: string
    color: CarteColor
    // Vide : la carte est aux deux
    ownerId: string | null
    owner: string | null
    notes: string | null
    favorite: boolean
}
