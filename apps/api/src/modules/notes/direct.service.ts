import { type Document, Hocuspocus } from '@hocuspocus/server'
import {
    ForbiddenException,
    Injectable,
    Logger,
    type OnApplicationBootstrap,
    type OnApplicationShutdown,
} from '@nestjs/common'
import { HttpAdapterHost } from '@nestjs/core'
import type { IncomingMessage, Server } from 'node:http'
import type { Duplex } from 'node:stream'
import { isDeepStrictEqual } from 'node:util'
import { type RawData, type WebSocket, WebSocketServer } from 'ws'
import { encodeStateAsUpdate } from 'yjs'
import { auth } from '../auth/auth'
import { getPhotoIds } from './content'
import { type PageDocument, readDocument } from './document'
import { NotesService, type PageEdit } from './notes.service'

interface Context {
    userId: string
}

// Ce qui est à l'écran, et ce qui reste à enregistrer
interface OpenPage {
    page: PageDocument
    edits: PageEdit[]
}

const PATH = '/api/notes/direct'
const MAX_MESSAGE = 10 * 1024 * 1024
const PAUSE = 800
// Quand on écrit longtemps sans pause
const MAX_WAIT = 5000
const RETRY_DELAY = 5000
// Revérifie la session de temps en temps : l'app se reconnecte toute seule
const MAX_CONNECTION = 60 * 60 * 1000

// Écriture à deux dans une note. Chaque page ouverte est un document Yjs, qui
// réunit les modifications de chacun
@Injectable()
export class DirectService
    implements OnApplicationBootstrap, OnApplicationShutdown
{
    private readonly logger = new Logger(DirectService.name)
    private readonly openPages = new WeakMap<Document, OpenPage>()
    private readonly sockets = new WebSocketServer({
        noServer: true,
        maxPayload: MAX_MESSAGE,
    })
    private readonly hocuspocus = new Hocuspocus<Context>({
        debounce: PAUSE,
        maxDebounce: MAX_WAIT,
        onAuthenticate: ({ documentName, requestHeaders }) =>
            this.authenticate(documentName, requestHeaders),
        onLoadDocument: ({ documentName, context }) =>
            this.notesService.getState(context.userId, Number(documentName)),
        afterLoadDocument: ({ document }) => {
            this.openPages.set(document, {
                page: readDocument(document),
                edits: [],
            })

            return Promise.resolve()
        },
        onChange: ({ document, context }) => {
            this.recordChange(document, context)

            return Promise.resolve()
        },
        // Garde en mémoire une page dont l'enregistrement a échoué, même quittée
        beforeUnloadDocument: ({ document, instance }) => {
            const isUnsaved = !!this.openPages.get(document)?.edits.length

            return isUnsaved && !instance.isShuttingDown
                ? Promise.reject(new Error())
                : Promise.resolve()
        },
        onStoreDocument: async (payload) => {
            try {
                await this.store(payload.document)
            } catch (error) {
                setTimeout(
                    () =>
                        void this.hocuspocus.storeDocumentHooks(
                            payload.document,
                            payload
                        ),
                    RETRY_DELAY
                ).unref()

                throw error
            }
        },
    })

    constructor(
        private readonly notesService: NotesService,
        private readonly adapterHost: HttpAdapterHost
    ) {}

    onApplicationBootstrap(): void {
        const server = this.adapterHost.httpAdapter.getHttpServer() as Server

        server.on('upgrade', (request, socket, head) =>
            this.upgrade(request, socket, head)
        )
    }

    async onApplicationShutdown(): Promise<void> {
        await this.hocuspocus.destroy()
        for (const socket of this.sockets.clients) socket.terminate()
    }

    async save(userId: string, id: number) {
        await this.notesService.get(userId, id)

        const document = this.hocuspocus.documents.get(`${id}`)
        if (document) {
            await this.hocuspocus.debouncer.executeNow(
                `onStoreDocument-${document.name}`
            )
            // Un enregistrement était peut-être déjà en cours
            await document.saveMutex.waitForUnlock()
        }

        return { id }
    }

    // Ferme les pages supprimées ou devenues privées chez qui les a ouvertes
    async checkAccess(): Promise<void> {
        const connections = [...this.hocuspocus.documents.values()].flatMap(
            (document) => document.getConnections()
        )

        await Promise.all(
            connections.map(async (connection) => {
                const { userId } = connection.context as Context
                const id = Number(connection.document.name)

                await this.notesService
                    .get(userId, id)
                    .catch(() => connection.close())
            })
        )
    }

    private upgrade(request: IncomingMessage, socket: Duplex, head: Buffer) {
        if (request.url?.split('?')[0] !== PATH) {
            socket.destroy()
            return
        }

        this.sockets.handleUpgrade(request, socket, head, (webSocket) =>
            this.connect(webSocket, request)
        )
    }

    private connect(webSocket: WebSocket, { headers }: IncomingMessage): void {
        const connection = this.hocuspocus.handleConnection(
            webSocket,
            new Request(`http://localhost${PATH}`, {
                headers: {
                    cookie: headers.cookie ?? '',
                    origin: headers.origin ?? '',
                },
            })
        )
        const timer = setTimeout(() => webSocket.close(), MAX_CONNECTION)

        webSocket.on('message', (data: RawData) =>
            connection.handleMessage(new Uint8Array(data as Buffer))
        )
        webSocket.on('close', (code, reason) => {
            clearTimeout(timer)
            connection.handleClose({ code, reason: reason.toString() })
        })
        webSocket.on('error', (error) => this.logger.warn(error.message))
    }

    // Les mêmes règles que pour le reste de l'API, dont les gardes ne
    // s'appliquent pas ici
    private async authenticate(
        documentName: string,
        headers: Headers
    ): Promise<Context> {
        const context = await auth.$context
        const session = await auth.api.getSession({ headers })

        if (
            !session ||
            session.user.invitedAt ||
            !context.isTrustedOrigin(headers.get('origin') ?? '') ||
            !/^\d+$/.test(documentName)
        ) {
            throw new ForbiddenException('Accès refusé')
        }

        await this.notesService.get(session.user.id, Number(documentName))

        return { userId: session.user.id }
    }

    private recordChange(document: Document, { userId }: Context): void {
        const openPage = this.openPages.get(document)
        const page = readDocument(document)
        if (!openPage || isDeepStrictEqual(page, openPage.page)) return

        const known = getPhotoIds(openPage.page.content)
        openPage.edits.push({
            userId,
            photoIds: getPhotoIds(page.content).filter(
                (id) => !known.includes(id)
            ),
        })
        openPage.page = page
    }

    private async store(document: Document): Promise<void> {
        const openPage = this.openPages.get(document)
        if (!openPage) return

        const edits = [...openPage.edits]
        await this.notesService.save(
            Number(document.name),
            openPage.page,
            encodeStateAsUpdate(document),
            edits
        )
        // Seulement une fois enregistrées, en cas d'échec
        openPage.edits.splice(0, edits.length)
    }
}
