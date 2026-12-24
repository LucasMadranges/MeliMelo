<template>
    <p v-if="error" class="error" role="alert">
        Chargement impossible, réessaie plus tard
    </p>
    <p v-else-if="isEmpty">{{ emptyText }}</p>
</template>

<script setup lang="ts">
defineProps<{
    isEmpty: boolean
    emptyText: string
    error?: unknown
}>()
</script>

<style scoped>
.error {
    color: var(--color-error);
}
</style>
