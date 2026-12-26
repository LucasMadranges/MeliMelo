<template>
    <div class="period-picker">
        <button
            type="button"
            :aria-label="previousLabel"
            @click="emit('previous')"
        >
            <ChevronLeft />
        </button>

        <div aria-live="polite">
            <h2>{{ title }}</h2>
            <span v-if="details">{{ details }}</span>
        </div>

        <button
            type="button"
            :aria-label="nextLabel"
            :disabled="isLast"
            @click="emit('next')"
        >
            <ChevronRight />
        </button>
    </div>
</template>

<script setup lang="ts">
import { ChevronLeft, ChevronRight } from '@lucide/vue'

defineProps<{
    title: string
    details?: string
    previousLabel: string
    nextLabel: string
    isLast?: boolean
}>()

const emit = defineEmits<{
    previous: []
    next: []
}>()
</script>

<style scoped>
.period-picker {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;

    div {
        text-align: center;
    }

    h2 {
        font-size: var(--text-tertiary-header);
    }

    span {
        font-size: var(--text-note);
    }

    /* La marge négative aligne la flèche sur le bord, avec une zone de 44 px */
    button {
        display: flex;
        border: none;
        background: none;
        padding: 10px;
        margin: 0 -10px;
        cursor: pointer;

        &:disabled {
            opacity: 0.3;
            cursor: default;
        }
    }
}
</style>
