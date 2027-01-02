import { describe, expect, it } from 'vitest'
import { decrypt, encrypt } from './secret'

describe('secret', () => {
    it('retrouve le texte, jamais chiffré deux fois pareil', () => {
        const secret = encrypt('abcd-efgh')

        expect(secret).not.toContain('abcd')
        expect(encrypt('abcd-efgh')).not.toBe(secret)
        expect(decrypt(secret)).toBe('abcd-efgh')
    })

    it('refuse un texte modifié', () => {
        const bytes = Buffer.from(encrypt('abcd-efgh'), 'base64')
        bytes[bytes.length - 1] ^= 1

        expect(() => decrypt(bytes.toString('base64'))).toThrow()
    })
})
