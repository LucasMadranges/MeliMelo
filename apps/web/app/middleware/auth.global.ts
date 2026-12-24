import type { Me } from '~/composables/me.type'

export default defineNuxtRouteMiddleware(async (to) => {
    const me = useMe()

    if (!me.value) {
        me.value = await useRequestFetch()<Me>('/api/me').catch((error) => {
            if (error.statusCode === 401) return null

            throw error
        })
    }

    if (!me.value) {
        return to.path === '/connexion' ? undefined : navigateTo('/connexion')
    }

    // Le mot de passe temporaire doit être remplacé avant tout le reste
    if (me.value.mustChangePassword) {
        return to.path === '/mot-de-passe'
            ? undefined
            : navigateTo('/mot-de-passe')
    }

    if (['/connexion', '/mot-de-passe'].includes(to.path)) {
        return navigateTo('/')
    }

    if (to.path.startsWith('/administration') && me.value.role !== 'admin') {
        return abortNavigation(createError({ statusCode: 404 }))
    }
})
