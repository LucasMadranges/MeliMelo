import type {
    NoteDetail,
    NoteDraft,
    NotePage,
    NoteResult,
    RecentNote,
} from '~/utils/notes.type'
import { createAutoSave, type SaveStatus } from '~/utils/auto-save'
import { getTitle, isSameContent } from '~/utils/notes'

const TIMEOUT = 10_000
const REFRESH_DELAY = 10_000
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

// Page ouverte, enregistrée toute seule
export const useNote = (id: number) => {
    const api = useApi('/api/notes')
    const load = () => api<NoteDetail>(`${id}`, { timeout: TIMEOUT })
    const loaded = useAsyncData(`note-${id}`, load)
    const { data: note } = loaded

    const title = ref('')
    const status = ref<SaveStatus>('saved')
    const hasChanged = ref(false)
    // Version de l'autre, quand on a écrit en même temps
    const other = shallowRef<NoteDetail | null>(null)
    // Contenu à remettre dans l'éditeur
    const incoming = shallowRef<NoteDetail['content']>()
    let content: NoteDetail['content']
    let version = 0

    const show = (page: NoteDetail) => {
        title.value = page.title
        content = page.content
        version = page.version
        incoming.value = page.content
    }

    // À appeler une fois la page chargée
    const start = () => {
        if (note.value) show(note.value)
    }

    const save = createAutoSave<NoteDraft>({
        send: async (draft) => {
            const saved = await api<NoteDetail>(`${id}`, {
                method: 'PUT',
                body: { ...draft, version },
                timeout: TIMEOUT,
            })
            version = saved.version
        },
        onStatus: (value) => {
            status.value = value
            if (value === 'conflict') void loadOther()
        },
    })

    const loadOther = async () => {
        try {
            const latest = await load()

            // Notre envoi était bien arrivé, mais sa réponse s'est perdue
            if (
                latest.title === title.value.trim() &&
                isSameContent(latest.content, content)
            ) {
                version = latest.version
                save.reset()
            } else {
                other.value = latest
            }
        } catch {
            status.value = 'offline'
        }
    }

    const change = (draft: Partial<NoteDraft>) => {
        title.value = draft.title ?? title.value
        content = draft.content ?? content
        hasChanged.value = true
        save.change({ title: title.value, content })
    }

    const keep = (page: NoteDraft, author: string | null) =>
        api('', {
            method: 'POST',
            body: {
                title: `${getTitle(page).slice(0, 150)} (version de ${author ?? "l'autre"})`,
                content: page.content,
                parentId: id,
            },
        })

    const { errorMessage: conflictError, send, loading } = useRequest()

    // La version écartée devient une sous-page, avant de changer quoi que ce soit
    const resolve = (isMine: boolean, me: string) =>
        send(async () => {
            const latest = other.value!

            if (isMine) {
                await keep(latest, latest.updatedBy)
                version = latest.version
                other.value = null
                await save.flush()
            } else {
                await keep({ title: title.value, content }, me)
                save.reset()
                show(latest)
                other.value = null
            }
        })

    // Montre ce que l'autre vient d'écrire, si on n'a rien en attente
    const reload = async () => {
        const isBusy = () => save.isDirty() || status.value !== 'saved'
        if (document.visibilityState !== 'visible' || isBusy()) return

        try {
            const latest = await load()
            if (latest.version > version && !isBusy()) show(latest)
        } catch {
            // Sera relu au prochain passage
        }
    }

    const saveOnHide = () => {
        if (document.visibilityState === 'hidden') void save.flush()
        else void reload()
    }

    const warnBeforeClosing = (event: BeforeUnloadEvent) => {
        if (save.isDirty()) event.preventDefault()
    }

    let timer: ReturnType<typeof setInterval>

    onMounted(() => {
        timer = setInterval(reload, REFRESH_DELAY)
        document.addEventListener('visibilitychange', saveOnHide)
        window.addEventListener('beforeunload', warnBeforeClosing)
    })
    onUnmounted(() => {
        save.stop()
        clearInterval(timer)
        document.removeEventListener('visibilitychange', saveOnHide)
        window.removeEventListener('beforeunload', warnBeforeClosing)
    })

    const leave = async () => {
        await save.flush()

        return (
            !save.isDirty() ||
            window.confirm(
                'Tes dernières modifications ne sont pas enregistrées et seront perdues. Quitter la page quand même ?'
            )
        )
    }

    onBeforeRouteLeave(leave)
    // D'une page à sa sous-page
    onBeforeRouteUpdate(leave)

    return {
        loaded,
        start,
        note,
        title,
        status,
        hasChanged,
        incoming,
        change,
        flush: save.flush,
        stop: save.stop,
        other,
        resolve,
        conflictError,
        resolving: loading,
    }
}
