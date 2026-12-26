import type { ParametresFitness, Programme } from '~/utils/fitness.type'

export const fitnessURL = '/api/fitness'

// Exercices, programmes ou activités de la personne connectée
export const useFitnessItems = <T>(name: string) => {
    const api = useApi(fitnessURL)

    return useAsyncData(`fitness-${name}`, () => api<T[]>(name), {
        default: () => [],
    })
}

export const useFitnessSettings = () => {
    const api = useApi(fitnessURL)

    return useAsyncData(
        'fitness-parametres',
        () => api<ParametresFitness>('parametres'),
        { default: () => ({ weight: null, rest: 20 }) }
    )
}

// Programme de la page ouverte, vide juste après sa suppression
export const useProgramme = async () => {
    const id = Number(useRoute().params.programmeId)
    const {
        data: programmes,
        error,
        refresh,
    } = await useFitnessItems<Programme>('programmes')

    if (!error.value && !programmes.value.some((item) => item.id === id)) {
        throw createError({ statusCode: 404, fatal: true })
    }

    return {
        programme: computed(() =>
            programmes.value.find((item) => item.id === id)
        ),
        refresh,
    }
}
