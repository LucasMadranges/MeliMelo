import { describe, expect, it } from 'vitest'
import { invitationMail } from './invitation'

const mail = invitationMail({
    firstName: 'Alex',
    invitedBy: 'Camille',
    email: 'alex@test.fr',
    password: 'K7mP-x4Rt-9wQh',
    expiresAt: new Date('2027-01-19T10:00:00Z'),
    url: 'http://localhost:3000',
})

describe('invitationMail', () => {
    it("annonce qui invite dans l'objet", () => {
        expect(mail.subject).toBe("Camille t'invite sur Méli Mélo")
    })

    it.each(['html', 'text'] as const)(
        'donne de quoi se connecter en %s',
        (format) => {
            expect(mail[format]).toContain('Bonjour Alex')
            expect(mail[format]).toContain('alex@test.fr')
            expect(mail[format]).toContain('K7mP-x4Rt-9wQh')
            expect(mail[format]).toContain('19 janvier')
            expect(mail[format]).toContain('http://localhost:3000')
        }
    )

    it('neutralise le HTML dans les prénoms', () => {
        const { html } = invitationMail({
            firstName: '<img src=x>',
            invitedBy: '<b>Camille</b>',
            email: 'alex@test.fr',
            password: 'K7mP-x4Rt-9wQh',
            expiresAt: new Date(),
            url: 'http://localhost:3000',
        })

        expect(html).not.toContain('<img src=x>')
        expect(html).not.toContain('<b>Camille</b>')
        expect(html).toContain('&lt;img src=x&gt;')
    })
})
