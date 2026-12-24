<template>
    <label>
        <span>{{ label }}</span>
        <slot />
    </label>
</template>

<script setup lang="ts">
defineProps<{
    label: string
}>()
</script>

<style scoped>
label {
    display: flex;
    flex-direction: column;
    gap: 6px;

    :slotted(input),
    :slotted(select) {
        border: 1px solid var(--color-border);
        border-radius: 12px;
        background-color: white;
        color: var(--color-black);
        padding: 12px;
        width: 100%;
        min-height: 46px;
        font-family: var(--font-family);
        font-size: var(--text-normal);
    }

    :slotted(input[type='color']) {
        padding: 6px;
    }
}
</style>
