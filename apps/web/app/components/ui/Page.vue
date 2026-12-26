<template>
    <div>
        <div class="top">
            <slot name="top" />
        </div>

        <div class="content">
            <p v-if="error" role="alert">
                Impossible de charger la page, réessaie plus tard.
            </p>

            <slot />
        </div>
    </div>
</template>

<script setup lang="ts">
defineProps<{
    error?: unknown
}>()
</script>

<style scoped>
.top {
    display: flex;
    flex-direction: column;
    gap: 20px;

    border-bottom-left-radius: var(--radius-panel);
    border-bottom-right-radius: var(--radius-panel);
    background-color: var(--color-primary);
    padding: 20px var(--page-margin) 24px;

    &:empty {
        padding-top: 0;
    }
}

.content {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: 24px var(--page-margin) var(--bottom-margin);

    > p[role='alert'] {
        color: var(--color-error);
    }
}
</style>
