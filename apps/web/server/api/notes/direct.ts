// Relaie l'écriture à deux vers l'API : le proxy de nuxt.config.ts ne laisse
// pas passer les connexions permanentes
interface Link {
    socket: WebSocket
    // Messages reçus avant que l'API réponde
    waiting: Uint8Array<ArrayBuffer>[]
}

const url = `${(process.env.API_URL ?? 'http://127.0.0.1:4000').replace(/^http/, 'ws')}/api/notes/direct`
const links = new Map<string, Link>()

export default defineWebSocketHandler({
    open(peer) {
        const { headers } = peer.request
        const socket = new WebSocket(url, {
            // Option propre à Node, absente des types du navigateur
            headers: {
                cookie: headers?.get('cookie') ?? '',
                origin: headers?.get('origin') ?? '',
            },
        } as unknown as string[])
        const link: Link = { socket, waiting: [] }
        links.set(peer.id, link)

        socket.binaryType = 'arraybuffer'
        socket.onopen = () => {
            for (const message of link.waiting.splice(0)) socket.send(message)
        }
        socket.onmessage = ({ data }) => {
            peer.send(new Uint8Array(data as ArrayBuffer))
        }
        socket.onclose = () => peer.close()
        // Suivi de onclose : l'app se reconnecte toute seule
        socket.onerror = () => {}
    },
    message(peer, message) {
        const link = links.get(peer.id)
        if (!link) return

        const data = new Uint8Array(message.uint8Array())
        if (link.socket.readyState === WebSocket.OPEN) link.socket.send(data)
        else link.waiting.push(data)
    },
    close(peer) {
        links.get(peer.id)?.socket.close()
        links.delete(peer.id)
    },
})
