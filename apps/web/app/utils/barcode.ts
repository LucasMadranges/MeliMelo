import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'
import writerUrl from 'zxing-wasm/writer/zxing_writer.wasm?url'
import { normalizeCode } from './frigo'
import type { CarteCode, CarteFormat } from './fidelite.type'
import { parseBoiteCode } from './pharmacie'
import type { BoiteCode } from './pharmacie.type'
import { closePhoto, loadPhoto } from './photo'

// Assez grand pour lire les barres, sans remplir la mémoire du téléphone
const MAX_SIZE = 2000

async function getPixels(file: File): Promise<ImageData> {
    const image = await loadPhoto(file)

    try {
        const { naturalWidth, naturalHeight } = image
        const scale = Math.min(
            1,
            MAX_SIZE / Math.max(naturalWidth, naturalHeight)
        )
        const width = Math.round(naturalWidth * scale)
        const height = Math.round(naturalHeight * scale)
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height

        const context = canvas.getContext('2d')!
        context.drawImage(image, 0, 0, width, height)

        return context.getImageData(0, 0, width, height)
    } finally {
        closePhoto(image)
    }
}

const carteFormats: CarteFormat[] = [
    'QRCode',
    'Aztec',
    'PDF417',
    'DataMatrix',
    'Code128',
    'Code39',
    'Code93',
    'ITF',
    'EAN13',
    'EAN8',
    'UPCE',
    'Codabar',
]

// Lecteur et dessinateur ne sont chargés qu'au premier besoin, et servis par
// l'app plutôt que par un site extérieur
async function loadReader() {
    const { prepareZXingModule, readBarcodes } =
        await import('zxing-wasm/reader')
    prepareZXingModule({ overrides: { locateFile: () => wasmUrl } })

    return readBarcodes
}

async function loadWriter() {
    const { prepareZXingModule, writeBarcode } =
        await import('zxing-wasm/writer')
    prepareZXingModule({ overrides: { locateFile: () => writerUrl } })

    return writeBarcode
}

// Lu sur le téléphone : la photo n'est jamais envoyée
export async function readBarcode(file: File): Promise<string | null> {
    const [pixels, readBarcodes] = await Promise.all([
        getPixels(file),
        loadReader(),
    ])
    const [barcode] = await readBarcodes(pixels, {
        formats: ['EAN13', 'EAN8', 'UPCA'],
        maxNumberOfSymbols: 1,
        tryHarder: true,
    })

    return barcode?.isValid ? normalizeCode(barcode.text) : null
}

// Le code carré d'un médicament donne aussi sa date. Les autres produits n'ont
// qu'un code-barres
export async function readBoiteCode(file: File): Promise<BoiteCode | null> {
    const [pixels, readBarcodes] = await Promise.all([
        getPixels(file),
        loadReader(),
    ])
    const barcodes = (
        await readBarcodes(pixels, {
            formats: ['DataMatrix', 'EAN13'],
            tryHarder: true,
            textMode: 'Plain',
        })
    ).filter(({ isValid }) => isValid)

    for (const { format, text } of barcodes) {
        const boite = format === 'DataMatrix' ? parseBoiteCode(text) : null

        if (boite) return boite
    }

    const barcode = barcodes.find(({ format }) => format === 'EAN13')

    return barcode ? { code: barcode.text, expiresOn: null } : null
}

const writeCode = async ({ code, format }: CarteCode) => {
    const writeBarcode = await loadWriter()

    return writeBarcode(code, { format, scale: 4, addQuietZones: true })
}

// Image du code, ou rien si le numéro ne convient pas à ce type
export async function drawCode(carte: CarteCode): Promise<string | null> {
    const drawn = await writeCode(carte).catch(() => null)

    return drawn && !drawn.error
        ? `data:image/svg+xml,${encodeURIComponent(drawn.svg)}`
        : null
}

// Code d'une carte de fidélité. « special » : la copie serait différente de
// l'original, et risquerait d'être refusée en caisse
export async function readCarteCode(
    file: File
): Promise<CarteCode | 'special' | null> {
    const [pixels, readBarcodes] = await Promise.all([
        getPixels(file),
        loadReader(),
    ])
    const [original] = await readBarcodes(pixels, {
        formats: carteFormats,
        maxNumberOfSymbols: 1,
        tryHarder: true,
    })

    if (!original?.isValid) return null

    const code = original.text
    const format = original.format as CarteFormat
    const copy = await writeCode({ code, format }).catch(() => null)

    if (!copy?.image) return 'special'

    const [read] = await readBarcodes(copy.image, { formats: [format] })
    const isSame =
        read?.text === code &&
        read.symbologyIdentifier === original.symbologyIdentifier

    return isSame ? { code, format } : 'special'
}
