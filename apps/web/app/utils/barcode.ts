import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'
import { normalizeCode } from './frigo'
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

// Lu sur le téléphone : la photo n'est jamais envoyée. Le lecteur n'est chargé
// qu'au premier scan
export async function readBarcode(file: File): Promise<string | null> {
    const [pixels, { prepareZXingModule, readBarcodes }] = await Promise.all([
        getPixels(file),
        import('zxing-wasm/reader'),
    ])

    // Servi par l'app, et non par un site extérieur
    prepareZXingModule({ overrides: { locateFile: () => wasmUrl } })

    const [barcode] = await readBarcodes(pixels, {
        formats: ['EAN13', 'EAN8', 'UPCA'],
        maxNumberOfSymbols: 1,
        tryHarder: true,
    })

    return barcode?.isValid ? normalizeCode(barcode.text) : null
}
