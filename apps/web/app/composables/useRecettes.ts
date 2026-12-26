import type { Plat, Repas } from '~/utils/recettes.type'

export const recettesURL = '/api/recettes'

// Plats partagés entre tous les comptes
export const usePlats = () => {
    const api = useApi(recettesURL)

    return useAsyncData('recettes-plats', () => api<Plat[]>('plats'), {
        default: () => [],
    })
}

export const useIngredientNames = () => {
    const api = useApi(recettesURL)

    return useAsyncData(
        'recettes-ingredients',
        () => api<string[]>('ingredients'),
        { default: () => [] }
    )
}

// Repas des sept jours à partir de la date donnée
export const useRepas = (start: Ref<string>) => {
    const api = useApi(recettesURL)

    return useAsyncData(
        () => `recettes-repas-${start.value}`,
        () => api<Repas[]>('repas', { query: { debut: start.value } }),
        { default: () => [] }
    )
}

// Plat de la page ouverte, vide juste après sa suppression
export const usePlat = async () => {
    const id = Number(useRoute().params.platId)
    const { data: plats, error, refresh } = await usePlats()

    if (!error.value && !plats.value.some((plat) => plat.id === id)) {
        throw createError({ statusCode: 404, fatal: true })
    }

    return {
        plat: computed(() => plats.value.find((plat) => plat.id === id)),
        error,
        refresh,
    }
}

// Nombre de personnes demandé dans l'adresse, sinon celui du plat
export const useServings = (plat: Ref<Plat | undefined>) => {
    const asked = Number(useRoute().query.personnes)
    const isValid = Number.isInteger(asked) && asked >= 1 && asked <= 50

    return ref(isValid ? asked : (plat.value?.servings ?? 1))
}

// Comme useItemForm, mais pour une liste pas encore envoyée : id est la place
export const useListForm = <T>(items: Ref<T[]>) => {
    const isOpen = ref(false)
    const id = ref<number | null>(null)
    const errorMessage = ref('')

    const open = (index: number | null = null) => {
        id.value = index
        errorMessage.value = ''
        isOpen.value = true
    }

    const save = (item: T) => {
        items.value =
            id.value === null
                ? [...items.value, item]
                : items.value.map((current, index) =>
                      index === id.value ? item : current
                  )
        isOpen.value = false
    }

    const remove = async () => {
        items.value = items.value.filter((_, index) => index !== id.value)
        isOpen.value = false
    }

    return reactive({
        isOpen,
        id,
        errorMessage,
        loading: false,
        open,
        save,
        remove,
    })
}

export type ListForm<T> = ReturnType<typeof useListForm<T>>
