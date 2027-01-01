import type { Carte, CarteCode, CarteColor, CarteFormat } from './fidelite.type'
import { simplify } from './recettes'

// Fond de la carte, et couleur du texte qui reste lisible dessus
export const carteColors: Record<
    CarteColor,
    { label: string; background: string; text: string }
> = {
    lagon: { label: 'Lagon', background: '#1f5c57', text: 'white' },
    ambre: { label: 'Ambre', background: '#da983d', text: '#1f1a14' },
    rouge: { label: 'Rouge', background: '#a8322a', text: 'white' },
    bleu: { label: 'Bleu', background: '#2f5d8c', text: 'white' },
    violet: { label: 'Violet', background: '#6b4a8c', text: 'white' },
    rose: { label: 'Rose', background: '#e3a6a1', text: '#1f1a14' },
    vert: { label: 'Vert', background: '#7fa05a', text: '#1f1a14' },
    encre: { label: 'Noir', background: '#1f1a14', text: 'white' },
}

export const carteFormats: Record<CarteFormat, string> = {
    EAN13: 'Code-barres (EAN-13)',
    EAN8: 'Code-barres court (EAN-8)',
    Code128: 'Code-barres (Code 128)',
    Code39: 'Code-barres (Code 39)',
    Code93: 'Code-barres (Code 93)',
    ITF: 'Code-barres (ITF)',
    UPCE: 'Code-barres (UPC-E)',
    Codabar: 'Code-barres (Codabar)',
    QRCode: 'QR code',
    Aztec: 'Code Aztec',
    PDF417: 'Code PDF417',
    DataMatrix: 'Code Data Matrix',
}

export const getCarteStyle = (color: CarteColor) => ({
    backgroundColor: carteColors[color].background,
    color: carteColors[color].text,
})

export const describeCode = (format: CarteFormat) =>
    carteFormats[format].startsWith('Code-barres')
        ? 'Code-barres'
        : carteFormats[format]

export function groupCartes(cartes: Carte[], query: string) {
    const text = simplify(query)

    if (text) {
        const found = cartes.filter(({ name }) => simplify(name).includes(text))

        return found.length ? [{ title: 'Résultats', cartes: found }] : []
    }

    const favorites = cartes.filter(({ favorite }) => favorite)
    const others = cartes.filter(({ favorite }) => !favorite)

    return [
        { title: 'Favoris', cartes: favorites },
        {
            title: favorites.length ? 'Autres cartes' : 'Cartes',
            cartes: others,
        },
    ].filter(({ cartes }) => cartes.length)
}

// Numéro recopié à la main : sans les espaces imprimés entre les chiffres
export function cleanNumber(text: string, format: CarteFormat): string {
    const number = text.trim()

    if (format === 'Code39') return number.toUpperCase()
    if (!['EAN13', 'EAN8', 'UPCE', 'ITF'].includes(format)) return number

    const digits = number.replace(/[\s.-]/g, '')

    // Un code américain à 12 chiffres est un EAN-13 sans son zéro
    return format === 'EAN13' && digits.length === 12 ? `0${digits}` : digits
}

export function formatCode({ code, format }: CarteCode): string {
    if (format === 'EAN13') {
        return `${code.slice(0, 1)} ${code.slice(1, 7)} ${code.slice(7)}`
    }
    if (format === 'EAN8') return `${code.slice(0, 4)} ${code.slice(4)}`

    return code
}
