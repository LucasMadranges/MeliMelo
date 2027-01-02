// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
    modules: ['@vite-pwa/nuxt', '@nuxt/eslint'],
    compatibilityDate: '2026-10-16',
    devtools: { enabled: true },
    css: ['@fontsource-variable/montserrat', '@fontsource-variable/roboto'],
    app: {
        head: {
            title: 'Méli Mélo',
            htmlAttrs: { lang: 'fr' },
            meta: [
                {
                    name: 'viewport',
                    content:
                        'width=device-width, initial-scale=1, viewport-fit=cover',
                },
                { name: 'theme-color', content: '#e3ca9e' },
                { name: 'apple-mobile-web-app-title', content: 'Méli Mélo' },
            ],
            link: [
                { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
                {
                    rel: 'icon',
                    type: 'image/svg+xml',
                    href: '/logos/favicon.svg',
                },
                {
                    rel: 'apple-touch-icon',
                    href: '/logos/apple-touch-icon.png',
                },
            ],
        },
    },
    devServer: {
        host: '0.0.0.0',
    },
    // Adresse du Mac sur le réseau local (nom-du-mac.local)
    vite: { server: { allowedHosts: ['.local'] } },
    // Pour server/api/notes/direct.ts
    nitro: { experimental: { websocket: true } },
    routeRules: {
        '/api/**': {
            proxy: `${process.env.API_URL ?? 'http://127.0.0.1:4000'}/api/**`,
        },
        '/animaux/**': { appLayout: 'animaux' },
        '/budgets/**': { appLayout: 'budgets' },
        '/fitness/**': { appLayout: 'fitness' },
        // Plein écran pendant l'effort
        '/fitness/seance/**': { appLayout: false },
        '/fitness/sortie/**': { appLayout: false },
        '/recettes/**': { appLayout: 'recettes' },
        // Plein écran pendant la cuisine
        '/recettes/cuisiner/**': { appLayout: false },
        '/administration/**': { appLayout: 'administration' },
    },
})
