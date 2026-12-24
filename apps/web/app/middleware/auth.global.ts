import type { Me } from '~/composables/me.type'

export default defineNuxtRouteMiddleware(async (to) => {
    const me = useMe()

    if (!me.value) {
        me.value = await useRequestFetch()<Me>('/api/me').catch((error) => {
            if (error.statusCode === 401) return null

            throw error
        })
    }

    if (!me.value && to.path !== '/connexion') return navigateTo('/connexion')
    if (me.value && to.path === '/connexion') return navigateTo('/')
})
