// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
    modules: ['@vite-pwa/nuxt', '@nuxt/eslint'],
    compatibilityDate: '2026-10-16',
    devtools: { enabled: true },
    devServer: {
        host: '0.0.0.0',
    },
    routeRules: {
        '/api/**': {
            proxy: `${process.env.API_URL ?? 'http://127.0.0.1:4000'}/api/**`,
        },
        '/budgets/**': { appLayout: 'budgets' },
    },
})
