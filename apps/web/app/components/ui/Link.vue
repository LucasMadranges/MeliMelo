<template>
    <NuxtLink class="link" :to="href">
        <slot></slot>
    </NuxtLink>
</template>

<script setup lang="ts">
defineProps<{
    href: string
}>()
</script>

<style scoped>
.link {
    display: flex;
    align-items: center;
    gap: 8px;

    border-radius: var(--radius-round);
    background-color: var(--color-card);
    color: var(--color-black);
    padding: 12px;
    min-height: 44px;
    width: fit-content;
    text-decoration: none;
}
</style>
