<template>
    <main>
        <!-- La fiche d'un plat a sa photo à la place de l'en-tête -->
        <UiHeader v-if="!isFiche" :title="title">
            <template #left>
                <UiButtonBack v-if="isForm" :fallback="platsPath" />
                <UiLink v-else href="/" aria-label="Accueil">
                    <House :size="20" />
                </UiLink>
            </template>

            <UiTabs v-if="!isForm" label="Recettes" :links="links" fill />
        </UiHeader>

        <slot />
    </main>
</template>

<script setup lang="ts">
import { House } from '@lucide/vue'

const platsPath = '/recettes/plats'
const newPath = `${platsPath}/nouveau`
const links = [
    { label: 'Plats', path: platsPath },
    { label: 'Planning', path: '/recettes/planning' },
]

const route = useRoute()

const isEdit = computed(() => route.path.endsWith('/modifier'))
const isForm = computed(() => route.path === newPath || isEdit.value)
const isFiche = computed(() => Boolean(route.params.platId) && !isEdit.value)
const title = computed(() => {
    if (isEdit.value) return 'Modifier le plat'

    return isForm.value ? 'Ajouter un plat' : 'Recettes'
})
</script>

<style scoped>
main {
    min-height: 100dvh;
}
</style>
