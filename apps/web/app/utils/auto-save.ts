export type SaveStatus =
    | 'saved'
    | 'waiting'
    | 'saving'
    | 'offline'
    | 'conflict'
    | 'removed'
    | 'refused'

interface AutoSaveOptions<T> {
    send: (draft: T) => Promise<unknown>
    onStatus: (status: SaveStatus) => void
}

const PAUSE = 800
// Quand on écrit longtemps sans pause
const MAX_WAIT = 5000
const RETRY_DELAY = 4000

const getFailure = (error: unknown): SaveStatus => {
    const status = (error as { statusCode?: number }).statusCode

    if (status === 409) return 'conflict'
    if (status === 404) return 'removed'
    if (status === 400 || status === 413) return 'refused'

    return 'offline'
}

// Enregistre tout seul, un envoi à la fois, et garde le texte en cas d'échec
export function createAutoSave<T>({ send, onStatus }: AutoSaveOptions<T>) {
    let draft: { value: T } | null = null
    let timer: ReturnType<typeof setTimeout> | undefined
    let waitingSince = 0
    let sending: Promise<void> | null = null
    let isStopped = false

    const schedule = (delay: number) => {
        clearTimeout(timer)
        timer = setTimeout(flush, delay)
    }

    const sendAll = async () => {
        while (draft && !isStopped) {
            const current = draft
            onStatus('saving')

            try {
                await send(current.value)
            } catch (error) {
                const failure = getFailure(error)
                onStatus(failure)
                waitingSince = Date.now()
                if (failure === 'offline' && !isStopped) schedule(RETRY_DELAY)
                return
            }

            // Modifié pendant l'envoi : un tour de plus
            if (draft === current) draft = null
        }

        onStatus('saved')
    }

    const change = (value: T) => {
        if (isStopped) return

        if (!draft) waitingSince = Date.now()
        draft = { value }
        if (sending) return

        onStatus('waiting')
        const waited = Date.now() - waitingSince
        schedule(Math.max(0, Math.min(PAUSE, MAX_WAIT - waited)))
    }

    function flush(): Promise<void> {
        clearTimeout(timer)
        if (!draft) return sending ?? Promise.resolve()

        sending ??= sendAll().finally(() => {
            sending = null
        })

        return sending
    }

    // Oublie ce qui n'est pas enregistré, après l'avoir mis à l'abri ailleurs
    const reset = () => {
        clearTimeout(timer)
        draft = null
        onStatus('saved')
    }

    const stop = () => {
        isStopped = true
        clearTimeout(timer)
        draft = null
    }

    return { change, flush, reset, stop, isDirty: () => draft !== null }
}
