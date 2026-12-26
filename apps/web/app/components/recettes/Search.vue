<template>
    <label>
        <Search :size="20" />
        <input
            v-model="query"
            type="search"
            :aria-label="label"
            :placeholder="label"
        />
    </label>
</template>

<script setup lang="ts">
import { Search } from '@lucide/vue'

defineProps<{
    label: string
}>()

const query = defineModel<string>({ required: true })
</script>

<style scoped>
label {
    display: flex;
    align-items: center;
    gap: 12px;

    border: 1px solid var(--color-border);
    border-radius: var(--radius-field);
    background-color: var(--color-card);
    padding: 0 16px;
    height: 56px;
    color: var(--color-text-soft);

    &:focus-within {
        outline: 2px solid var(--color-lagoon);
        outline-offset: 2px;
    }

    input {
        appearance: none;
        flex: 1;
        border: none;
        background: none;
        min-width: 0;
        height: 100%;
        color: var(--color-black);
        outline: none;
    }
}
</style>
