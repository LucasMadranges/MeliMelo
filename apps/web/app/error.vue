<template>
    <main>
        <img src="/logos/logo.svg" alt="" width="168" height="112" />

        <div>
            <span v-if="page.code" class="code">Erreur {{ page.code }}</span>
            <h1>{{ page.title }}</h1>
            <p>{{ page.text }}</p>
        </div>

        <UiButton v-if="page.canRetry" @click="retry">Réessayer</UiButton>
        <UiButton v-else @click="clearError({ redirect: '/' })">
            Retour à l'accueil
        </UiButton>
    </main>
</template>

<script setup lang="ts">
import type { NuxtError } from '#app'
import { groups } from '~/components/navigation/items.type'

const props = defineProps<{
    error: NuxtError
}>()

const route = useRoute()
// Les pages réservées à l'administrateur répondent 404, comme si elles n'existaient pas
const modules = groups
    .filter(({ adminOnly }) => !adminOnly)
    .flatMap(({ links }) => links.map(({ path }) => path))

const page = computed(() =>
    getErrorPage(props.error.statusCode ?? 500, route.path, modules)
)

const retry = () => reloadNuxtApp({ force: true })
</script>

<style scoped>
main {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 24px;

    background-color: var(--color-primary);
    padding: calc(24px + env(safe-area-inset-top)) var(--page-margin)
        var(--bottom-margin);
    min-height: 100dvh;
    text-align: center;

    div {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
    }

    h1 {
        text-wrap: balance;
    }

    .code {
        border-radius: var(--radius-round);
        background-color: var(--color-card);
        padding: 4px 12px;
        font-size: var(--text-note);
        font-weight: 500;
    }
}
</style>
