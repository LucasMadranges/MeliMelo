import type { ComputedRef, Ref } from 'vue'
import { addDays } from '~/utils/fitness'
import type {
    Calendrier,
    CalendrierPage,
    Reglages,
} from '~/utils/calendrier.type'

export const calendrierURL = '/api/calendrier'

const MINUTE = 60 * 1000
const MAX_AGE = 5 * MINUTE

const empty = (): CalendrierPage => ({
    icloud: 'ok',
    evenements: [],
    autres: [],
    calendriers: [],
})

// Jours affichés, relus régulièrement car ils changent aussi depuis l'iPhone
const useDays = (
    key: string,
    today: Ref<string>,
    days: ComputedRef<string[]>
) => {
    const api = useApi(calendrierURL)
    let loadedAt = 0
    let timer: ReturnType<typeof setInterval> | undefined

    // iCloud peut être lent : la page s'affiche sans l'attendre
    const {
        data: page,
        error,
        status,
        refresh,
    } = useAsyncData(
        key,
        async () => {
            const result = await api<CalendrierPage>('', {
                query: { from: days.value[0], to: days.value.at(-1) },
            })
            loadedAt = Date.now()

            return result
        },
        { default: empty, lazy: true, server: false, watch: [days] }
    )

    const refreshIfOlder = (age: number) => {
        today.value = getToday()
        if (!document.hidden && Date.now() - loadedAt >= age) refresh()
    }

    // Après une panne, nouvel essai chaque minute
    const check = () =>
        refreshIfOlder(page.value.icloud === 'indisponible' ? 0 : MAX_AGE)
    const checkOnReturn = () => refreshIfOlder(MINUTE)

    onMounted(() => {
        timer = setInterval(check, MINUTE)
        document.addEventListener('visibilitychange', checkOnReturn)
    })

    onUnmounted(() => {
        clearInterval(timer)
        document.removeEventListener('visibilitychange', checkOnReturn)
    })

    return { page, error, status, refresh }
}

export const useCalendrier = (day?: string) => {
    const today = ref(getToday())
    const month = ref((day ?? today.value).slice(0, 7))
    const days = computed(() => getMonthDays(month.value))

    return { ...useDays('calendrier', today, days), today, month, days }
}

// Aujourd'hui et les six jours suivants, pour l'accueil
export const useSemaine = () => {
    const today = ref(getToday())
    const days = computed(() =>
        Array.from({ length: 7 }, (_, index) => addDays(today.value, index))
    )

    return { ...useDays('calendrier-semaine', today, days), today, days }
}

export const useCalendriers = () => {
    const api = useApi(calendrierURL)

    return useAsyncData(
        'calendrier-calendriers',
        () => api<Calendrier[]>('calendriers'),
        { default: () => [] }
    )
}

// Relit la liste dans iCloud : chargé seulement à l'ouverture du panneau
export const useReglages = () => {
    const api = useApi(calendrierURL)

    return useAsyncData(
        'calendrier-reglages',
        () => api<Reglages>('reglages'),
        { immediate: false, server: false }
    )
}
