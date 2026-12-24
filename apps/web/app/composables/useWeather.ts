import type { Weather } from '~/components/accueil/weather.type'

const MINUTE = 60 * 1000
const MAX_AGE = 15 * MINUTE

// Météo de l'accueil, rechargée tous les quarts d'heure tant qu'il est affiché
export const useWeather = async () => {
    const api = useApi('/api')
    const today = ref(getToday())
    // Partagé avec le serveur, pour afficher la même heure au chargement
    const now = useState('weather-now', () => Date.now())
    let timer: ReturnType<typeof setInterval> | undefined

    const load = async () =>
        (await api<{ weather: Weather | null }>('weather')).weather

    const refreshIfOld = async () => {
        today.value = getToday()
        now.value = Date.now()

        const age = now.value - (weather.value?.updatedAt ?? 0)
        if (document.hidden || age < MAX_AGE) return

        try {
            // En cas de panne, garde la dernière météo connue
            weather.value = (await load()) ?? weather.value
            now.value = Date.now()
        } catch {
            // Nouvel essai à la minute suivante
        }
    }

    onMounted(() => {
        now.value = Date.now()
        timer = setInterval(refreshIfOld, MINUTE)
        // Un téléphone en veille met le minuteur en pause
        document.addEventListener('visibilitychange', refreshIfOld)
    })

    onUnmounted(() => {
        clearInterval(timer)
        document.removeEventListener('visibilitychange', refreshIfOld)
    })

    // En cas d'erreur, l'accueil s'affiche simplement sans météo
    const { data: weather } = await useAsyncData('weather', load)

    const age = computed(() => now.value - (weather.value?.updatedAt ?? 0))

    return { weather, today, age }
}
