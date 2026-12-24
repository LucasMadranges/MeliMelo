import { expect, it } from 'vitest'
import { getErrorPage } from './error'

const modules = ['/courses', '/budgets']

it('affiche le code 404 pour une page inconnue', () => {
    expect(getErrorPage(404, '/nimporte', modules)).toMatchObject({
        code: 404,
        title: "Cette page n'existe pas",
        canRetry: false,
    })
})

it("n'affiche pas de code pour un module à venir", () => {
    const page = getErrorPage(404, '/courses', modules)

    expect(page.code).toBeUndefined()
    expect(page.title).toBe("C'est pour bientôt")
})

it.each([502, 503, 504])('annonce un serveur indisponible en %i', (code) => {
    expect(getErrorPage(code, '/', modules)).toMatchObject({
        code,
        title: 'Méli Mélo ne répond pas',
        canRetry: true,
    })
})

it('annonce un problème de l’app pour les autres erreurs', () => {
    expect(getErrorPage(500, '/courses', modules)).toMatchObject({
        code: 500,
        title: "Quelque chose s'est mal passé",
        canRetry: true,
    })
})
