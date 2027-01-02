import { HocuspocusProvider } from '@hocuspocus/provider'
import * as Y from 'yjs'
import { getOthers, type Person, replaceText } from '~/utils/direct'

const SAVE_TIMEOUT = 5000
// Laisse passer les coupures et les envois trop courts pour être remarqués
const OFFLINE_DELAY = 2000
const SAVING_DELAY = 500

export type NoteStatus =
    | 'opening'
    | 'saved'
    | 'saving'
    | 'offline'
    // Supprimée, devenue privée, ou session expirée
    | 'refused'

// Vrai seulement si la situation dure
const useLasting = (source: () => boolean, delay: number) => {
    const isLasting = ref(false)
    let timer: ReturnType<typeof setTimeout>

    watch(source, (value) => {
        clearTimeout(timer)
        if (value) timer = setTimeout(() => (isLasting.value = true), delay)
        else isLasting.value = false
    })
    onUnmounted(() => clearTimeout(timer))

    return isLasting
}

// Page ouverte, écrite en direct avec l'autre
export const useNote = (id: number, savedTitle: () => string) => {
    const api = useApi('/api/notes')
    const me = useMe()
    const provider = shallowRef<HocuspocusProvider>()
    const title = ref('')
    const isReady = ref(false)
    const hasChanged = ref(false)
    const isConnected = ref(true)
    const isUnsaved = ref(false)
    const isRefused = ref(false)
    const people = ref<Person[]>([])
    let isStopped = false

    const isOffline = useLasting(() => !isConnected.value, OFFLINE_DELAY)
    const isSaving = useLasting(() => isUnsaved.value, SAVING_DELAY)

    const status = computed((): NoteStatus => {
        if (isRefused.value) return 'refused'
        if (isOffline.value) return 'offline'
        if (!isReady.value) return 'opening'

        return isSaving.value ? 'saving' : 'saved'
    })

    const open = () => {
        const document = new Y.Doc()
        const field = document.getText('title')
        const { protocol, host } = window.location
        const direct = new HocuspocusProvider({
            url: `${protocol.replace('http', 'ws')}//${host}/api/notes/direct`,
            name: `${id}`,
            document,
            onSynced: () => {
                isConnected.value = true
                title.value = field.toJSON()
                isReady.value = true
            },
            onClose: () => {
                isConnected.value = false
                // L'API ferme la page quand son accès change
                void direct.authenticate()
            },
            onAuthenticationFailed: () => {
                isRefused.value = true
            },
            onUnsyncedChanges: ({ number }) => {
                isUnsaved.value = number > 0
            },
            onAwarenessChange: () => {
                people.value = getOthers(
                    direct.awareness!.getStates(),
                    me.value?.id
                )
            },
        })

        field.observe(() => {
            title.value = field.toJSON()
        })
        document.on('update', (_update: Uint8Array, origin: unknown) => {
            if (origin !== direct) hasChanged.value = true
        })
        provider.value = direct
    }

    const changeTitle = (text: string) => {
        if (isReady.value) {
            replaceText(provider.value!.document.getText('title'), text)
        }
    }

    const hasUnsent = () =>
        !isStopped && hasChanged.value && !!provider.value?.hasUnsyncedChanges

    // Attend que tout soit enregistré, pour que les autres pages soient à jour
    const save = async () => {
        if (!hasChanged.value || status.value === 'refused' || isStopped) return

        const end = Date.now() + SAVE_TIMEOUT
        while (hasUnsent() && isConnected.value && Date.now() < end) {
            await new Promise((resolve) => setTimeout(resolve, 20))
        }
        if (hasUnsent()) return

        // Sinon, l'API l'enregistre d'elle-même juste après
        await api(`${id}/enregistrement`, {
            method: 'POST',
            timeout: SAVE_TIMEOUT,
        }).catch(() => {})
    }

    const leave = async () => {
        await save()

        return (
            !hasUnsent() ||
            window.confirm(
                'Tes dernières modifications ne sont pas enregistrées et seront perdues. Quitter la page quand même ?'
            )
        )
    }

    // Page supprimée par nous : plus rien à enregistrer
    const stop = () => {
        isStopped = true
        provider.value?.destroy()
    }

    const disconnect = () => provider.value?.disconnect()
    const connect = () => void provider.value?.connect()
    const warnBeforeClosing = (event: BeforeUnloadEvent) => {
        if (hasUnsent()) event.preventDefault()
    }

    onMounted(() => {
        open()
        window.addEventListener('offline', disconnect)
        window.addEventListener('online', connect)
        window.addEventListener('beforeunload', warnBeforeClosing)
    })
    onUnmounted(() => {
        if (!isStopped) stop()
        window.removeEventListener('offline', disconnect)
        window.removeEventListener('online', connect)
        window.removeEventListener('beforeunload', warnBeforeClosing)
    })

    onBeforeRouteLeave(leave)
    // D'une page à sa sous-page
    onBeforeRouteUpdate(leave)

    return {
        provider,
        // Celui de la liste, le temps d'ouvrir la page
        title: computed(() => (isReady.value ? title.value : savedTitle())),
        status,
        isReady,
        hasChanged,
        people,
        changeTitle,
        save,
        stop,
    }
}
