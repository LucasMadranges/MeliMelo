import type { Article, KnownIngredient } from '~/utils/courses.type'

export const coursesURL = '/api/courses'

const REFRESH_DELAY = 3000
const TIMEOUT = 8000
const ERROR_DELAY = 6000

// Ingrédients déjà utilisés, avec leur rayon
export const useKnownIngredients = () => {
    const api = useApi(coursesURL)

    return useAsyncData(
        'courses-ingredients',
        () => api<KnownIngredient[]>('ingredients'),
        { default: () => [] }
    )
}

// Liste partagée, relue régulièrement pour voir ce que fait l'autre personne
export const useArticles = () => {
    const api = useApi(coursesURL)
    const load = () => api<Article[]>('', { timeout: TIMEOUT })
    // Attendu par la page, car onMounted ne marche plus après un await
    const loaded = useAsyncData('courses-articles', load, {
        default: () => [],
    })
    const { data: articles, error, refresh } = loaded

    const isOffline = ref(false)
    const checkError = ref('')
    // Change à chaque coche : une lecture partie avant n'est plus à jour
    let version = 0
    let pending = 0
    let isLoading = false

    const reload = async () => {
        if (document.visibilityState !== 'visible' || pending || isLoading) {
            return
        }

        const current = version
        isLoading = true

        try {
            const list = await load()

            if (current === version) articles.value = list
            error.value = undefined
            isOffline.value = false
        } catch {
            isOffline.value = true
        } finally {
            isLoading = false
        }
    }

    const check = async (article: Article, checked: boolean) => {
        const show = (value: boolean) => {
            articles.value = articles.value.map((item) =>
                item.id === article.id ? { ...item, checked: value } : item
            )
        }

        // Affiché tout de suite, sans attendre la réponse
        version++
        pending++
        checkError.value = ''
        clearTimeout(errorTimer)
        show(checked)

        try {
            await api(`${article.id}/coche`, {
                method: 'PUT',
                body: { checked },
                timeout: TIMEOUT,
            })
        } catch {
            show(!checked)
            checkError.value = `« ${article.name} » n'a pas été ${checked ? 'coché' : 'décoché'}, vérifie la connexion.`
            errorTimer = setTimeout(() => {
                checkError.value = ''
            }, ERROR_DELAY)
        } finally {
            version++
            pending--
        }
    }

    let timer: ReturnType<typeof setInterval>
    let errorTimer: ReturnType<typeof setTimeout>

    onMounted(() => {
        timer = setInterval(reload, REFRESH_DELAY)
        document.addEventListener('visibilitychange', reload)
    })
    onUnmounted(() => {
        clearInterval(timer)
        clearTimeout(errorTimer)
        document.removeEventListener('visibilitychange', reload)
    })

    return { loaded, articles, error, refresh, check, checkError, isOffline }
}
