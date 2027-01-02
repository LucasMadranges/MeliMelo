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

// Mois affiché, relu régulièrement car il change aussi depuis l'iPhone
export const useCalendrier = () => {
    const api = useApi(calendrierURL)
    const today = ref(getToday())
    const month = ref(today.value.slice(0, 7))
    const days = computed(() => getMonthDays(month.value))
    let loadedAt = 0
    let timer: ReturnType<typeof setInterval> | undefined

    // iCloud peut être lent : le mois s'affiche sans l'attendre
    const {
        data: page,
        error,
        status,
        refresh,
    } = useAsyncData(
        'calendrier',
        async () => {
            const result = await api<CalendrierPage>('', {
                query: { from: days.value[0], to: days.value.at(-1) },
            })
            loadedAt = Date.now()

            return result
        },
        { default: empty, lazy: true, server: false, watch: [month] }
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

    return { page, error, status, refresh, today, month, days }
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
