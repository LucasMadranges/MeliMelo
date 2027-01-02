export interface Sharing {
    isShared: boolean
    isOwner: boolean
    isReadOnly: boolean
    organizer: string | null
    people: { email: string; name: string | null; accepted: boolean }[]
}

const entities: Record<string, string> = {
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    amp: '&',
}

const decode = (text: string) =>
    text
        .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
        .replace(
            /&(lt|gt|quot|apos|amp);/g,
            (_, name: string) => entities[name]
        )
        .trim()

export const escapeXml = (text: string) =>
    text.replace(/[<>&"']/g, (sign) => `&#${sign.charCodeAt(0)};`)

// Contenu de chaque balise, quel que soit son préfixe
const readAll = (xml: string, name: string) =>
    Array.from(
        xml.matchAll(
            new RegExp(
                `<((?:[\\w-]+:)?${name})(?:\\s[^>]*)?>([\\s\\S]*?)</\\1>`,
                'g'
            )
        ),
        (match) => match[2]
    )

const has = (xml: string, name: string) =>
    new RegExp(`<(?:[\\w-]+:)?${name}[\\s/>]`).test(xml)

const readName = (xml: string) =>
    decode(readAll(xml, 'common-name')[0] ?? '') || null

// Réponse d'iCloud sur un seul calendrier
export function readSharing(xml: string): Sharing {
    const type = readAll(xml, 'resourcetype')[0] ?? ''
    const [rights] = readAll(xml, 'current-user-privilege-set')
    const [invite = ''] = readAll(xml, 'invite')
    const isReceived = has(type, 'shared')

    return {
        isShared: isReceived || has(type, 'shared-owner'),
        isOwner: !isReceived,
        isReadOnly:
            rights !== undefined &&
            !['all', 'write', 'write-content'].some((name) =>
                has(rights, name)
            ),
        organizer: readName(readAll(invite, 'organizer')[0] ?? ''),
        people: readAll(invite, 'user').map((user) => ({
            email: decode(readAll(user, 'href')[0] ?? '')
                .replace(/^mailto:/i, '')
                .toLowerCase(),
            name: readName(user),
            accepted: has(user, 'invite-accepted'),
        })),
    }
}
