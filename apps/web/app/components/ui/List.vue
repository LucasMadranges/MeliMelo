<template>
    <section>
        <h3 v-if="title">{{ title }}</h3>

        <div class="rows">
            <slot />
        </div>
    </section>
</template>

<script setup lang="ts">
defineProps<{
    title?: string
}>()
</script>

<style scoped>
section {
    display: flex;
    flex-direction: column;
    gap: 12px;

    .rows {
        border-radius: var(--radius-card);
        background-color: var(--color-card);
        padding: 4px 16px;
    }
}
</style>
