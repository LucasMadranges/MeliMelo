<template>
    <div class="month-picker">
        <button
            type="button"
            aria-label="Mois précédent"
            @click="emit('change', shiftMonth(period.month, -1))"
        >
            <ChevronLeft />
        </button>

        <div aria-live="polite">
            <h2>{{ formatMonth(period.month) }}</h2>
            <span>{{ formatPeriod(period.start, period.end) }}</span>
        </div>

        <button
            type="button"
            aria-label="Mois suivant"
            @click="emit('change', shiftMonth(period.month, 1))"
        >
            <ChevronRight />
        </button>
    </div>
</template>

<script setup lang="ts">
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import type { Suivi } from '~/utils/budget.type'

defineProps<{
    period: Suivi['period']
}>()

const emit = defineEmits<{
    change: [month: string]
}>()
</script>

<style scoped>
.month-picker {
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
    }
}
</style>
