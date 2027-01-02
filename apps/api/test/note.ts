import { HocuspocusProvider } from '@hocuspocus/provider'
import type { AddressInfo } from 'node:net'
import { WebSocket } from 'ws'
import * as Y from 'yjs'
import { getCookie, type TestApp } from './app'

const TIMEOUT = 3000

// Ouvre une note en direct, comme le fait l'éditeur
export async function openNote(
    app: TestApp,
    firstName: string | null,
    id: number,
    origin = 'http://localhost:3000'
) {
    const cookie = firstName ? await getCookie(app, firstName) : []
    const { port } = app.getHttpServer().address() as AddressInfo
    const headers = {
        Origin: origin,
        Cookie: cookie.map((value) => value.split(';')[0]).join('; '),
    }
    const document = new Y.Doc()

    class Socket extends WebSocket {
        constructor(url: string) {
            super(url, { headers })
        }
    }

    const provider = new HocuspocusProvider({
        url: `ws://127.0.0.1:${port}/api/notes/direct`,
        name: `${id}`,
        document,
        WebSocketPolyfill: Socket,
    })
    let isRefused = false
    provider.on('authenticationFailed', () => {
        isRefused = true
    })
    // Accès à revérifier, comme dans l'app
    provider.on('close', () => void provider.authenticate())

    const waitFor = async (check: () => boolean) => {
        const end = Date.now() + TIMEOUT
        while (!check()) {
            if (Date.now() > end) throw new Error('Trop long')
            await new Promise((resolve) => setTimeout(resolve, 10))
        }
    }

    await waitFor(() => provider.synced || isRefused)

    return {
        document,
        isRefused: () => isRefused,
        waitFor,
        // Ajoute du texte au début du premier paragraphe
        write: async (text: string) => {
            const block = document
                .getXmlFragment('content')
                .get(0) as Y.XmlElement
            document.transact(() => {
                if (!block.length) block.insert(0, [new Y.XmlText()])
                ;(block.get(0) as Y.XmlText).insert(0, text)
            })
            await waitFor(() => !provider.hasUnsyncedChanges)
        },
        addPhoto: async (photoId: number) => {
            const photo = new Y.XmlElement<{ photoId: number }>('photo')
            photo.setAttribute('photoId', photoId)
            document
                .getXmlFragment('content')
                .push([photo as unknown as Y.XmlElement])
            await waitFor(() => !provider.hasUnsyncedChanges)
        },
        setTitle: async (title: string) => {
            const field = document.getText('title')
            document.transact(() => {
                field.delete(0, field.length)
                field.insert(0, title)
            })
            await waitFor(() => !provider.hasUnsyncedChanges)
        },
        getText: () => document.getXmlFragment('content').toJSON(),
        close: () => provider.destroy(),
    }
}

export type OpenNote = Awaited<ReturnType<typeof openNote>>
