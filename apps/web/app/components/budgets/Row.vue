<template>
    <button type="button">
        <span class="dot" :style="[`background-color: ${color}`]"></span>

        <span class="text">
            <span class="name">{{ name }}</span>
            <span v-if="$slots.default" class="details"><slot /></span>
        </span>

        <strong v-if="amount" :class="{ positive }">{{ amount }}</strong>
        <ChevronRight v-else class="chevron" :size="20" />
    </button>
</template>

<script setup lang="ts">
import { ChevronRight } from '@lucide/vue'

withDefaults(
    defineProps<{
        name: string
        amount?: string
        color?: string
        positive?: boolean
    }>(),
    { amount: undefined, color: 'var(--color-lagoon)' }
)
</script>

<style scoped>
button {
    display: flex;
    align-items: center;
    gap: 12px;

    border: none;
    background: none;
    padding: 12px 0;
    width: 100%;
    text-align: left;
    cursor: pointer;

    .dot {
        flex-shrink: 0;
        border-radius: var(--radius-round);
        width: 12px;
        height: 12px;
    }

    .text {
        flex: 1;
        display: flex;
        flex-direction: column;
        min-width: 0;
    }

    .name {
        font-weight: 500;
        overflow-wrap: anywhere;
    }

    .details {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0 6px;
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }

    strong {
        font-family: var(--font-montserrat);
        font-weight: 600;
        white-space: nowrap;

        &.positive {
            color: var(--color-positive);
        }
    }

    .chevron {
        color: var(--color-text-soft);
    }
}
</style>
