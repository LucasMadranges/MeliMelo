<template>
    <div class="filters" :class="{ fill }" role="group" :aria-label="label">
        <button
            v-for="option in options"
            :key="option.value"
            type="button"
            :aria-pressed="selected === option.value"
            @click="selected = option.value"
        >
            {{ option.label }}
        </button>
    </div>
</template>

<script setup lang="ts" generic="T extends string">
defineProps<{
    label: string
    options: { value: T; label: string }[]
    // Partage toute la largeur, quand il y a peu de choix
    fill?: boolean
}>()

const selected = defineModel<T>({ required: true })
</script>

<style scoped>
.filters {
    display: flex;
    gap: 8px;
    margin: 0 -24px;
    padding: 0 24px;
    overflow-x: auto;
    scrollbar-width: none;

    &.fill button {
        flex: 1;
    }

    button {
        flex-shrink: 0;
        border: none;
        border-radius: var(--radius-round);
        background-color: var(--color-card);
        padding: 0 16px;
        height: 44px;
        font-size: var(--text-note);
        font-weight: 500;
        cursor: pointer;

        &:focus-visible {
            outline-offset: -2px;
        }

        &[aria-pressed='true'] {
            background-color: var(--color-black);
            color: white;
        }
    }
}
</style>
