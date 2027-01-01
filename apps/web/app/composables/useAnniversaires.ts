import type { CompteLie, Idee, Personne } from '~/utils/anniversaires.type'

export const anniversairesURL = '/api/anniversaires'

export const usePersonnes = () => {
    const api = useApi(anniversairesURL)

    return useAsyncData('anniversaires', () => api<Personne[]>(''), {
        default: () => [],
    })
}

// Comptes de l'app, pour en associer un à une fiche
export const useComptesLies = () => {
    const api = useApi(anniversairesURL)

    return useAsyncData(
        'anniversaires-comptes',
        () => api<CompteLie[]>('comptes'),
        { default: () => [] }
    )
}

// Personne de la page ouverte, vide juste après sa suppression
export const usePersonne = async () => {
    const id = Number(useRoute().params.personneId)
    const { data: personnes, error, refresh } = await usePersonnes()

    if (!error.value && !personnes.value.some((item) => item.id === id)) {
        throw createError({ statusCode: 404, fatal: true })
    }

    return {
        personne: computed(() =>
            personnes.value.find((item) => item.id === id)
        ),
        error,
        refresh,
    }
}

export const useIdees = () => {
    const api = useApi(anniversairesURL)
    const path = `${useRoute().params.personneId as string}/idees`

    return useAsyncData(`anniversaires-${path}`, () => api<Idee[]>(path), {
        default: () => [],
    })
}
