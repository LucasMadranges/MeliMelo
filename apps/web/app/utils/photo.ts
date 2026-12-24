const MAX_SIZE = 1000

// Redessine la photo en plus petit, ce qui retire aussi ses informations
// cachées, comme le lieu de la prise de vue
export async function shrinkPhoto(file: File): Promise<Blob> {
    const url = URL.createObjectURL(file)

    try {
        const image = new Image()
        image.src = url
        await image.decode()

        const { naturalWidth: width, naturalHeight: height } = image
        const scale = Math.min(1, MAX_SIZE / Math.max(width, height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(width * scale)
        canvas.height = Math.round(height * scale)

        const context = canvas.getContext('2d')!
        context.fillStyle = 'white'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.drawImage(image, 0, 0, canvas.width, canvas.height)

        return await new Promise((resolve, reject) =>
            canvas.toBlob(
                (blob) => (blob ? resolve(blob) : reject(new Error())),
                'image/jpeg',
                0.85
            )
        )
    } finally {
        URL.revokeObjectURL(url)
    }
}

export const getPhotoUrl = (id: number) => `/api/animaux/photos/${id}`
