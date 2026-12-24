<template>
    <main>
        <header>
            <div class="title">
                <UiLink href="/" aria-label="Accueil">
                    <House :size="20" />
                </UiLink>

                <h1>{{ title }}</h1>

                <UiLink
                    v-if="isSettings"
                    href="/budgets/suivi"
                    aria-label="Fermer les paramètres"
                >
                    <X :size="20" />
                </UiLink>
                <UiLink v-else :href="settingsPath" aria-label="Paramètres">
                    <Settings :size="20" />
                </UiLink>
            </div>

            <nav v-if="!isSettings" ref="navigation" aria-label="Budget">
                <NuxtLink
                    v-for="link in links"
                    :key="link.path"
                    :to="link.path"
                >
                    {{ link.label }}
                </NuxtLink>
            </nav>
        </header>

        <slot />
    </main>
</template>

<script setup lang="ts">
import { House, Settings, X } from '@lucide/vue'

const settingsPath = '/budgets/parametres'
const links = [
    { label: 'Suivi', path: '/budgets/suivi' },
    { label: 'Transactions', path: '/budgets/transactions' },
    { label: 'Revenus', path: '/budgets/revenus' },
    { label: 'Pochettes', path: '/budgets/pochettes' },
    { label: 'Charges fixes', path: '/budgets/charges-fixes' },
    { label: 'Épargne', path: '/budgets/epargne' },
]

const route = useRoute()
const navigation = useTemplateRef('navigation')

const isSettings = computed(() => route.path === settingsPath)
const title = computed(
    () =>
        links.find((link) => link.path === route.path)?.label ??
        (isSettings.value ? 'Paramètres' : 'Budget')
)

// Garde l'onglet actif visible sur téléphone
const showActiveLink = () => {
    navigation.value
        ?.querySelector('.router-link-active')
        ?.scrollIntoView({ inline: 'center', block: 'nearest' })
}

onMounted(showActiveLink)
watch(() => route.path, showActiveLink, { flush: 'post' })
</script>

<style scoped>
main {
    min-height: 100dvh;

    header {
        display: flex;
        flex-direction: column;
        gap: 20px;
        background-color: var(--color-primary);
        padding: calc(24px + env(safe-area-inset-top)) var(--page-margin) 0;
    }

    .title {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;

        h1 {
            font-size: var(--text-secondary-header);
            font-weight: 600;
        }
    }

    nav {
        display: flex;
        gap: 8px;
        margin: 0 -24px;
        padding: 0 24px;
        overflow-x: auto;
        scrollbar-width: none;

        a {
            display: flex;
            align-items: center;
            flex-shrink: 0;

            border-radius: var(--radius-round);
            background-color: var(--color-card);
            color: var(--color-black);
            padding: 0 16px;
            height: 44px;
            font-size: var(--text-note);
            font-weight: 500;
            text-decoration: none;

            &:focus-visible {
                outline-offset: -2px;
            }

            &.router-link-active {
                background-color: var(--color-black);
                color: white;
            }
        }
    }
}
</style>
