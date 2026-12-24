import {
    details,
    escapeHtml,
    mailLayout,
    note,
    paragraph,
    type Mail,
} from './layout'

interface Invitation {
    firstName: string
    invitedBy: string
    email: string
    password: string
    expiresAt: Date
    url: string
}

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    timeZone: 'Europe/Paris',
})

export function invitationMail({
    firstName,
    invitedBy,
    email,
    password,
    expiresAt,
    url,
}: Invitation): Mail {
    const date = dateFormatter.format(expiresAt).replace(/^1 /, '1er ')
    const title = 'Bienvenue dans Méli Mélo'
    const reason = `Tu reçois cet e-mail car ${invitedBy} a créé un compte pour toi.`

    return {
        subject: `${invitedBy} t'invite sur Méli Mélo`,
        html: mailLayout({
            title,
            preview: 'Voici ton mot de passe temporaire pour te connecter.',
            content: [
                paragraph(`Bonjour ${escapeHtml(firstName)},`),
                paragraph(
                    `<strong>${escapeHtml(invitedBy)}</strong> t'invite à rejoindre Méli Mélo. Voici de quoi te connecter pour la première fois.`
                ),
                details([
                    ['E-mail', email],
                    ['Mot de passe temporaire', password],
                ]),
                note(
                    `Ce mot de passe est valable <strong>jusqu'au ${date}</strong>. Tu choisiras le tien dès ta première connexion.`
                ),
            ].join('\n'),
            button: { label: 'Ouvrir Méli Mélo', url },
            reason,
        }),
        text: `${title}

Bonjour ${firstName},

${invitedBy} t'invite à rejoindre Méli Mélo. Voici de quoi te connecter pour la première fois.

E-mail : ${email}
Mot de passe temporaire : ${password}

Ce mot de passe est valable jusqu'au ${date}. Tu choisiras le tien dès ta première connexion.

Ouvrir Méli Mélo : ${url}

${reason}
`,
    }
}
