import { getCropArea, type Crop } from './crop'

const MAX_SIZE = 1000
const MAX_CROPPED_SIZE = 600

export async function loadPhoto(file: File): Promise<HTMLImageElement> {
    const image = new Image()
    image.src = URL.createObjectURL(file)

    try {
        await image.decode()
    } catch (error) {
        closePhoto(image)
        throw error
    }

    return image
}

// Libère la mémoire du téléphone
export const closePhoto = (image: HTMLImageElement) =>
    URL.revokeObjectURL(image.src)

interface Area {
    x: number
    y: number
    width: number
    height: number
}

// Redessine la photo en plus petit, ce qui retire aussi ses informations
// cachées, comme le lieu de la prise de vue
function drawPhoto(
    image: HTMLImageElement,
    { x, y, width, height }: Area,
    maxSize: number
): Promise<Blob> {
    const scale = Math.min(1, maxSize / Math.max(width, height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)

    const context = canvas.getContext('2d')!
    context.fillStyle = 'white'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(
        image,
        x,
        y,
        width,
        height,
        0,
        0,
        canvas.width,
        canvas.height
    )

    return new Promise((resolve, reject) =>
        canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error())),
            'image/jpeg',
            0.85
        )
    )
}

export const shrinkPhoto = (image: HTMLImageElement) =>
    drawPhoto(
        image,
        { x: 0, y: 0, width: image.naturalWidth, height: image.naturalHeight },
        MAX_SIZE
    )

export const cropPhoto = (image: HTMLImageElement, crop: Crop) => {
    const { x, y, size } = getCropArea(
        { width: image.naturalWidth, height: image.naturalHeight },
        crop
    )

    return drawPhoto(
        image,
        { x, y, width: size, height: size },
        MAX_CROPPED_SIZE
    )
}

export const getPhotoUrl = (id: number) => `/api/photos/${id}`
