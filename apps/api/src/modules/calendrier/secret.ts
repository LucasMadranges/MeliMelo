import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12
const TAG_LENGTH = 16

function getKey(): Buffer {
    const key = Buffer.from(process.env.ICLOUD_ENCRYPTION_KEY ?? '', 'base64')

    if (key.length !== 32) {
        throw new Error(
            'ICLOUD_ENCRYPTION_KEY doit contenir 32 octets en base64'
        )
    }

    return key
}

export function encrypt(text: string): string {
    const iv = randomBytes(IV_LENGTH)
    const cipher = createCipheriv(ALGORITHM, getKey(), iv)
    const content = Buffer.concat([
        cipher.update(text, 'utf-8'),
        cipher.final(),
    ])

    return Buffer.concat([iv, cipher.getAuthTag(), content]).toString('base64')
}

export function decrypt(secret: string): string {
    const bytes = Buffer.from(secret, 'base64')
    const start = IV_LENGTH + TAG_LENGTH
    const decipher = createDecipheriv(
        ALGORITHM,
        getKey(),
        bytes.subarray(0, IV_LENGTH),
        { authTagLength: TAG_LENGTH }
    )
    decipher.setAuthTag(bytes.subarray(IV_LENGTH, start))

    return Buffer.concat([
        decipher.update(bytes.subarray(start)),
        decipher.final(),
    ]).toString('utf-8')
}
