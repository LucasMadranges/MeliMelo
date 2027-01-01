<template>
    <div class="colors" role="group" :aria-label="title">
        <h3>{{ title }}</h3>
        <div>
            <button
                v-for="{ value, label } in colors"
                :key="label"
                type="button"
                :aria-label="label"
                :aria-pressed="(selected ?? null) === value"
                :style="{ [text ? 'color' : 'backgroundColor']: value ?? '' }"
                @click="emit('choose', value)"
            >
                A
            </button>
        </div>
    </div>
</template>

<script setup lang="ts">
defineProps<{
    title: string
    colors: { value: string | null; label: string }[]
    selected?: string | null
    // Colore la lettre plutôt que le fond
    text?: boolean
}>()

const emit = defineEmits<{
    choose: [color: string | null]
}>()
</script>

<style scoped>
.colors {
    display: flex;
    flex-direction: column;
    gap: 8px;

    h3 {
        font-family: inherit;
        font-size: var(--text-note);
        font-weight: 500;
    }

    div {
        display: flex;
        justify-content: space-between;
    }

    button {
        border: 1px solid var(--color-border);
        border-radius: var(--radius-round);
        background-color: var(--color-card);
        width: 44px;
        height: 44px;
        font-weight: 500;
        cursor: pointer;

        &[aria-pressed='true'] {
            border: 2px solid var(--color-black);
        }
    }
}
</style>
