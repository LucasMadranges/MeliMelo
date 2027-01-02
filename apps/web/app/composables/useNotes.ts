import type { NotePage, NoteResult, RecentNote } from '~/utils/notes.type'

const SEARCH_DELAY = 250

// Une clé par écran : avec la même, Nuxt garderait l'ancienne liste en passant
// de l'un à l'autre
export const useNotes = (screen: string) => {
    const api = useApi('/api')

    return useAsyncData(`notes-${screen}`, () => api<NotePage[]>('notes'), {
        default: () => [],
    })
}

// Pour l'accueil, relu en revenant sur l'app
export const useRecentNotes = () => {
    const api = useApi('/api/notes')
    const now = ref(Date.now())
    const { data: notes, refresh } = useAsyncData(
        'notes-recentes',
        () => api<RecentNote[]>('recentes'),
        { default: () => [], lazy: true, server: false }
    )

    const refreshOnReturn = () => {
        if (document.hidden) return
        now.value = Date.now()
        void refresh()
    }

    onMounted(() =>
        document.addEventListener('visibilitychange', refreshOnReturn)
    )
    onUnmounted(() =>
        document.removeEventListener('visibilitychange', refreshOnReturn)
    )

    return { notes, now }
}

// Crée une page vide, puis l'ouvre
export const useNewNote = () => {
    const api = useApi('/api/notes')
    const { errorMessage, loading, send } = useRequest()

    const create = (place: { parentId: number | null; isPrivate: boolean }) =>
        send(async () => {
            const { id } = await api<{ id: number }>('', {
                method: 'POST',
                body: { ...place, title: '' },
            })
            await navigateTo(`/notes/${id}`)
        })

    return { create, errorMessage, loading }
}

export const useNoteSearch = () => {
    const api = useApi('/api/notes')
    const query = ref('')
    const results = ref<NoteResult[] | null>(null)
    const hasFailed = ref(false)
    let timer: ReturnType<typeof setTimeout>

    watch(query, (text) => {
        clearTimeout(timer)
        hasFailed.value = false

        if (!text.trim()) {
            results.value = null
            return
        }

        timer = setTimeout(async () => {
            try {
                const found = await api<NoteResult[]>('recherche', {
                    query: { q: text },
                })
                // Le texte a pu changer pendant la recherche
                if (text === query.value) results.value = found
            } catch {
                hasFailed.value = text === query.value
            }
        }, SEARCH_DELAY)
    })

    onUnmounted(() => clearTimeout(timer))

    return { query, results, hasFailed }
}
