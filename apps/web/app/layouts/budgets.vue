<template>
    <main>
        <UiHeader :title="title">
            <template #left>
                <UiButtonBack v-if="isSettings" fallback="/budgets/suivi" />
                <UiLink v-else href="/" aria-label="Accueil">
                    <House :size="20" />
                </UiLink>
            </template>

            <template v-if="!isSettings" #right>
                <UiLink :href="settingsPath" aria-label="Paramètres">
                    <Settings :size="20" />
                </UiLink>
            </template>

            <UiTabs v-if="!isSettings" label="Budget" :links="links" />
        </UiHeader>

        <slot />
    </main>
</template>

<script setup lang="ts">
import { House, Settings } from '@lucide/vue'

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

const isSettings = computed(() => route.path === settingsPath)
const title = computed(
    () =>
        links.find((link) => link.path === route.path)?.label ??
        (isSettings.value ? 'Paramètres' : 'Budget')
)
</script>

<style scoped>
main {
    min-height: 100dvh;
}
</style>
