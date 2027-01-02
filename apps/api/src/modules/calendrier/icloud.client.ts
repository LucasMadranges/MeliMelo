import { Injectable } from '@nestjs/common'
import {
    createCalendarObject,
    DAVClient,
    deleteCalendarObject,
    fetchCalendarObjects,
    updateCalendarObject,
} from 'tsdav'
import { escapeXml, readSharing, type Sharing } from './sharing'

const TIMEOUT = 10_000
const DEFAULT_COLOR = '#1F5C57'

const SHARING = `<d:propfind xmlns:d="DAV:" xmlns:cs="http://calendarserver.org/ns/">
<d:prop><d:resourcetype/><d:current-user-privilege-set/><cs:invite/></d:prop>
</d:propfind>`

export interface Login {
    appleId: string
    password: string
}

export interface IcloudCalendar {
    url: string
    name: string
    color: string
    isReadOnly: boolean
    isShared: boolean
}

export interface IcloudEvent {
    url: string
    etag: string
    ics: string
}

export type IcloudFailure = 'refuse' | 'interdit' | 'conflit' | 'indisponible'

export class IcloudError extends Error {
    constructor(
        readonly reason: IcloudFailure,
        details = ''
    ) {
        super(`iCloud : ${reason} ${details}`.trim())
    }
}

const getHeaders = ({ appleId, password }: Login) => ({
    authorization: `Basic ${Buffer.from(`${appleId}:${password}`).toString('base64')}`,
})

// Toutes les requêtes passent ici, celles de tsdav aussi
const send = async (
    input: string | URL | Request,
    init?: RequestInit
): Promise<Response> => {
    const response = await fetch(input, {
        ...init,
        signal: AbortSignal.timeout(TIMEOUT),
    }).catch((error: unknown) => {
        throw new IcloudError('indisponible', String(error))
    })

    if (response.status === 401) throw new IcloudError('refuse')

    return response
}

function assertOk({ ok, status }: Response): void {
    if (ok) return
    if (status === 403) throw new IcloudError('interdit')
    if ([404, 409, 412].includes(status)) throw new IcloudError('conflit')

    throw new IcloudError('indisponible', `réponse ${status}`)
}

// tsdav lève ses propres erreurs quand une réponse est inattendue
async function run<T>(action: () => Promise<T>): Promise<T> {
    try {
        return await action()
    } catch (error) {
        if (error instanceof IcloudError) throw error

        const message = error instanceof Error ? error.message : String(error)
        throw new IcloudError(
            /invalid credentials/i.test(message) ? 'refuse' : 'indisponible',
            message
        )
    }
}

// Remplacé par un faux dans les tests
@Injectable()
export class IcloudClient {
    listCalendars(login: Login): Promise<IcloudCalendar[]> {
        return run(async () => {
            const client = await this.connect(login)
            const calendars = (await client.fetchCalendars()).filter(
                ({ components }) => !components || components.includes('VEVENT')
            )

            return Promise.all(
                calendars.map(async ({ url, displayName, calendarColor }) => {
                    const { isShared, isReadOnly } = await this.getSharing(
                        login,
                        url
                    )

                    return {
                        url,
                        name:
                            (typeof displayName === 'string' &&
                                displayName.trim()) ||
                            'Sans nom',
                        // iCloud ajoute la transparence à la fin
                        color:
                            /^#[\da-f]{6}/i.exec(String(calendarColor))?.[0] ??
                            DEFAULT_COLOR,
                        isReadOnly,
                        isShared,
                    }
                })
            )
        })
    }

    listEvents(
        login: Login,
        calendarUrl: string,
        start: string,
        end: string
    ): Promise<IcloudEvent[]> {
        return this.fetchEvents(login, calendarUrl, {
            timeRange: { start, end },
        })
    }

    async getEvent(
        login: Login,
        calendarUrl: string,
        url: string
    ): Promise<Omit<IcloudEvent, 'url'> | null> {
        const [event] = await this.fetchEvents(login, calendarUrl, {
            objectUrls: [url],
        })

        return event ?? null
    }

    create(
        login: Login,
        calendarUrl: string,
        uid: string,
        ics: string
    ): Promise<void> {
        return run(async () =>
            assertOk(
                await createCalendarObject({
                    calendar: { url: calendarUrl },
                    filename: `${uid}.ics`,
                    iCalString: ics,
                    headers: getHeaders(login),
                    fetch: send,
                })
            )
        )
    }

    update(login: Login, url: string, etag: string, ics: string) {
        return run(async () =>
            assertOk(
                await updateCalendarObject({
                    calendarObject: { url, etag, data: ics },
                    headers: getHeaders(login),
                    fetch: send,
                })
            )
        )
    }

    remove(login: Login, url: string, etag: string) {
        return run(async () =>
            assertOk(
                await deleteCalendarObject({
                    calendarObject: { url, etag },
                    headers: getHeaders(login),
                    fetch: send,
                })
            )
        )
    }

    createCalendar(login: Login, uid: string, name: string, color: string) {
        return run(async () => {
            const { account } = await this.connect(login)

            assertOk(
                await this.request(
                    login,
                    new URL(`${uid}/`, account!.homeUrl).href,
                    'MKCALENDAR',
                    `<c:mkcalendar xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav" xmlns:a="http://apple.com/ns/ical/">
<d:set><d:prop>
<d:displayname>${escapeXml(name)}</d:displayname>
<a:calendar-color>${color}FF</a:calendar-color>
<c:supported-calendar-component-set><c:comp name="VEVENT"/></c:supported-calendar-component-set>
</d:prop></d:set>
</c:mkcalendar>`
                )
            )
        })
    }

    getSharing(login: Login, url: string): Promise<Sharing> {
        return run(async () => {
            const response = await this.request(
                login,
                url,
                'PROPFIND',
                SHARING,
                { depth: '0' }
            )
            assertOk(response)

            return readSharing(await response.text())
        })
    }

    // La personne reçoit une invitation à accepter sur son iPhone
    invite(login: Login, url: string, name: string, email: string) {
        return run(async () =>
            assertOk(
                await this.request(
                    login,
                    url,
                    'POST',
                    `<cs:share xmlns:d="DAV:" xmlns:cs="http://calendarserver.org/ns/">
<cs:set>
<d:href>mailto:${escapeXml(email)}</d:href>
<cs:summary>${escapeXml(name)}</cs:summary>
<cs:read-write/>
</cs:set>
</cs:share>`
                )
            )
        )
    }

    private async connect({ appleId, password }: Login): Promise<DAVClient> {
        const client = new DAVClient({
            serverUrl: process.env.CALDAV_URL || 'https://caldav.icloud.com',
            credentials: { username: appleId, password },
            authMethod: 'Basic',
            defaultAccountType: 'caldav',
            fetch: send,
        })
        await client.login()

        return client
    }

    private fetchEvents(
        login: Login,
        calendarUrl: string,
        filter: Pick<
            Parameters<typeof fetchCalendarObjects>[0],
            'objectUrls' | 'timeRange'
        >
    ): Promise<IcloudEvent[]> {
        return run(async () => {
            const objects = await fetchCalendarObjects({
                calendar: { url: calendarUrl },
                ...filter,
                headers: getHeaders(login),
                fetch: send,
            })

            return objects
                .filter(({ data }) => data)
                .map(({ url, etag, data }) => ({
                    url: new URL(url, calendarUrl).href,
                    etag: etag ?? '',
                    ics: String(data),
                }))
        })
    }

    private request(
        login: Login,
        url: string,
        method: string,
        body: string,
        headers: Record<string, string> = {}
    ): Promise<Response> {
        return send(url, {
            method,
            body,
            headers: {
                ...getHeaders(login),
                'content-type': 'application/xml; charset=utf-8',
                ...headers,
            },
        })
    }
}
