<template>
    <div class="month-picker">
        <button
            type="button"
            aria-label="Mois précédent"
            @click="month = shiftMonth(month, -1)"
        >
            <ChevronLeft />
        </button>

        <h1 aria-live="polite">{{ formatMonth(month) }}</h1>

        <button
            type="button"
            aria-label="Mois suivant"
            @click="month = shiftMonth(month, 1)"
        >
            <ChevronRight />
        </button>
    </div>
</template>

<script setup lang="ts">
import { ChevronLeft, ChevronRight } from '@lucide/vue'

const month = defineModel<string>({ required: true })
</script>

<style scoped>
.month-picker {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;

    h1 {
        font-size: var(--text-secondary-header);
        text-align: center;
    }

    button {
        display: flex;
        border: 1px solid var(--color-border);
        border-radius: 100px;
        background-color: white;
        color: var(--color-black);
        padding: 9px;
        cursor: pointer;
    }
}
</style>
