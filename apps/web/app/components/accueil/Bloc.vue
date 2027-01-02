<template>
    <section>
        <NuxtLink :to="path">
            <h2>{{ title }}</h2>
            <ChevronRight :size="20" aria-hidden="true" />
        </NuxtLink>

        <slot />
    </section>
</template>

<script setup lang="ts">
import { ChevronRight } from '@lucide/vue'

defineProps<{
    title: string
    // Page ouverte par le titre
    path: string
}>()
</script>

<style scoped>
section {
    border-radius: var(--radius-card);
    background-color: var(--color-card);
    padding: 4px 16px;

    > a {
        display: flex;
        align-items: center;
        justify-content: space-between;
        min-height: 44px;
        color: var(--color-black);
        text-decoration: none;
    }

    h2 {
        font-family: inherit;
        font-size: inherit;
        font-weight: 500;
    }
}
</style>
