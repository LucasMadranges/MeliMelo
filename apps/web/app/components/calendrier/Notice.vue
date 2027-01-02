<template>
    <section>
        <div class="text">
            <component :is="icon" :size="20" aria-hidden="true" />
            <div>
                <h3>{{ title }}</h3>
                <p>{{ text }}</p>
            </div>
        </div>

        <slot />
    </section>
</template>

<script setup lang="ts">
import type { Component } from 'vue'

defineProps<{
    icon: Component
    title: string
    text: string
}>()
</script>

<style scoped>
section {
    display: flex;
    flex-direction: column;
    gap: 12px;
    border-radius: var(--radius-card);
    background-color: var(--color-amber-soft);
    padding: 16px;

    .text {
        display: flex;
        gap: 12px;
    }

    h3 {
        font-family: inherit;
        font-weight: 500;
    }

    p {
        font-size: var(--text-note);
    }
}
</style>
