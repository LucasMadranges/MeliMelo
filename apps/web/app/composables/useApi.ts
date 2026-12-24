export const useApi = () => {
    const nuxtApp = useNuxtApp()
    const me = useMe()

    return $fetch.create({
        baseURL: '/api/budget',
        headers: useRequestHeaders(['cookie']),
        async onResponseError({ response }) {
            if (response.status !== 401) return

            // Session expirée : retour à la connexion
            me.value = null
            await nuxtApp.runWithContext(() => navigateTo('/connexion'))
        },
    })
}
