interface ErrorPage {
    code?: number
    title: string
    text: string
    canRetry: boolean
}

export function getErrorPage(
    code: number,
    path: string,
    modules: string[]
): ErrorPage {
    if (code === 404 && modules.includes(path)) {
        return {
            title: "C'est pour bientôt",
            text: "Cette partie de Méli Mélo n'est pas encore prête.",
            canRetry: false,
        }
    }

    if (code === 404) {
        return {
            code,
            title: "Cette page n'existe pas",
            text: "Le lien est peut-être incomplet, ou la page a changé d'adresse.",
            canRetry: false,
        }
    }

    if ([502, 503, 504].includes(code)) {
        return {
            code,
            title: 'Méli Mélo ne répond pas',
            text: 'Le serveur redémarre peut-être. Réessaie dans une minute.',
            canRetry: true,
        }
    }

    return {
        code,
        title: "Quelque chose s'est mal passé",
        text: "Le problème vient de l'app, pas de toi. Réessaie dans un instant.",
        canRetry: true,
    }
}
