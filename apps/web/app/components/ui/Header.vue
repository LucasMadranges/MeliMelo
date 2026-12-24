<template>
    <header>
        <div class="title">
            <slot name="left" />
            <h1>{{ title }}</h1>
            <slot name="right">
                <!-- Garde le titre centré -->
                <span class="space"></span>
            </slot>
        </div>

        <slot />
    </header>
</template>

<script setup lang="ts">
defineProps<{
    title: string
}>()
</script>

<style scoped>
header {
    display: flex;
    flex-direction: column;
    gap: 20px;
    background-color: var(--color-primary);
    padding: calc(24px + env(safe-area-inset-top)) var(--page-margin) 0;

    .title {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
    }

    h1 {
        font-size: var(--text-secondary-header);
        font-weight: 600;
    }

    .space {
        width: 44px;
    }
}
</style>
