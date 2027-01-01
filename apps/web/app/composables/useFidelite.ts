import type { Carte } from '~/utils/fidelite.type'

export const useCartes = () => {
    const api = useApi('/api')

    return useAsyncData('fidelite', () => api<Carte[]>('fidelite'), {
        default: () => [],
    })
}

// Carte de la page ouverte, vide juste après sa suppression
export const useCarte = async () => {
    const id = Number(useRoute().params.carteId)
    const { data: cartes, error, refresh } = await useCartes()

    if (!error.value && !cartes.value.some((carte) => carte.id === id)) {
        throw createError({ statusCode: 404, fatal: true })
    }

    return {
        carte: computed(() => cartes.value.find((carte) => carte.id === id)),
        error,
        refresh,
    }
}
