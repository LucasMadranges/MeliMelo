export interface PhotoSize {
    width: number
    height: number
}

// x et y : décalage du centre de la photo par rapport au centre du cercle,
// en part du diamètre du cercle
export interface Crop {
    x: number
    y: number
    zoom: number
}

export const MAX_ZOOM = 4

export const startCrop: Crop = { x: 0, y: 0, zoom: 1 }

const clamp = (value: number, min: number, max: number) =>
    Math.min(max, Math.max(min, value))

// Taille affichée, en part du diamètre : sans zoom, le petit côté fait 1
export const getCropSize = (
    { width, height }: PhotoSize,
    zoom: number
): PhotoSize => {
    const scale = zoom / Math.min(width, height)

    return { width: width * scale, height: height * scale }
}

// La photo doit toujours remplir le cercle
const keepInside = (photo: PhotoSize, { x, y, zoom }: Crop): Crop => {
    const { width, height } = getCropSize(photo, zoom)
    const maxX = (width - 1) / 2
    const maxY = (height - 1) / 2

    return { x: clamp(x, -maxX, maxX), y: clamp(y, -maxY, maxY), zoom }
}

export const moveCrop = (
    photo: PhotoSize,
    { x, y, zoom }: Crop,
    moveX: number,
    moveY: number
): Crop => keepInside(photo, { x: x + moveX, y: y + moveY, zoom })

// Garde au centre du cercle ce qui s'y trouvait
export const zoomCrop = (
    photo: PhotoSize,
    crop: Crop,
    newZoom: number
): Crop => {
    const zoom = clamp(newZoom, 1, MAX_ZOOM)
    const ratio = zoom / crop.zoom

    return keepInside(photo, { x: crop.x * ratio, y: crop.y * ratio, zoom })
}

// Carré à garder, en pixels de la photo
export const getCropArea = (photo: PhotoSize, { x, y, zoom }: Crop) => {
    const size = Math.min(photo.width, photo.height) / zoom

    return {
        x: photo.width / 2 - (x + 0.5) * size,
        y: photo.height / 2 - (y + 0.5) * size,
        size,
    }
}
