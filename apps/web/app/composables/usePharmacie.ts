import type { Medicament } from '~/utils/pharmacie.type'

export const pharmacieURL = '/api/pharmacie'

export const useMedicaments = () => {
    const api = useApi(pharmacieURL)

    return useAsyncData('pharmacie', () => api<Medicament[]>(''), {
        default: () => [],
    })
}

// Médicament de la page ouverte, vide juste après sa suppression
export const useMedicament = async () => {
    const id = Number(useRoute().params.medicamentId)
    const { data: medicaments, error, refresh } = await useMedicaments()

    if (!error.value && !medicaments.value.some((item) => item.id === id)) {
        throw createError({ statusCode: 404, fatal: true })
    }

    return {
        medicament: computed(() =>
            medicaments.value.find((item) => item.id === id)
        ),
        medicaments,
        error,
        refresh,
    }
}
