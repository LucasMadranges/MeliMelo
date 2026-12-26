<template>
    <main>
        <UiHeader :title="title">
            <template #left>
                <UiButtonBack v-if="isDetail" :fallback="fallback" />
                <UiLink v-else href="/" aria-label="Accueil">
                    <House :size="20" />
                </UiLink>
            </template>

            <template v-if="!isDetail" #right>
                <UiLink :href="settingsPath" aria-label="Paramètres">
                    <Settings :size="20" />
                </UiLink>
            </template>

            <UiTabs v-if="!isDetail" label="Fitness" :links="links" />
        </UiHeader>

        <slot />
    </main>
</template>

<script setup lang="ts">
import { House, Settings } from '@lucide/vue'
import type { Programme } from '~/utils/fitness.type'

const settingsPath = '/fitness/parametres'
const links = [
    { label: 'Suivi', path: '/fitness/suivi' },
    { label: 'Programmes', path: '/fitness/programmes' },
    { label: 'Exercices', path: '/fitness/exercices' },
    { label: 'Activités', path: '/fitness/activites' },
]

const route = useRoute()
const { data: programmes } = await useFitnessItems<Programme>('programmes')

const isSettings = computed(() => route.path === settingsPath)
const isDetail = computed(
    () => isSettings.value || Boolean(route.params.programmeId)
)
const fallback = computed(() =>
    isSettings.value ? '/fitness/suivi' : '/fitness/programmes'
)
const title = computed(() => {
    if (isSettings.value) return 'Paramètres'

    const id = Number(route.params.programmeId)

    return programmes.value.find((item) => item.id === id)?.name ?? 'Fitness'
})
</script>

<style scoped>
main {
    min-height: 100dvh;
}
</style>
