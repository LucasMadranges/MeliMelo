<template>
    <div class="page">
        <p v-if="error" role="alert">
            Impossible de charger la page, réessaie plus tard.
        </p>

        <slot />
    </div>
</template>

<script setup lang="ts">
defineProps<{
    error?: unknown
}>()
</script>

<style scoped>
.page {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: 24px var(--page-margin) var(--bottom-margin);

    p {
        color: var(--color-error);
    }
}
</style>
