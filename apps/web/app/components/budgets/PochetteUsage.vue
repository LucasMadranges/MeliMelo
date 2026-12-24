<template>
    <span class="usage">
        <span class="amounts">
            <span
                >{{ formatAmount(pochette.spent) }} sur
                {{ formatAmount(pochette.amount) }}</span
            >
            <span :class="{ over: isOver }">{{ remainingText }}</span>
        </span>

        <UiProgressBar
            :value="pochette.spent"
            :max="pochette.amount"
            :color="isOver ? 'var(--color-error)' : pochette.color"
        />
    </span>
</template>

<script setup lang="ts">
import type { PochetteUsage } from '~/utils/budget.type'

const props = defineProps<{
    pochette: PochetteUsage
}>()

const isOver = computed(() => props.pochette.remaining < 0)

const remainingText = computed(() =>
    isOver.value
        ? `Dépassée de ${formatAmount(-props.pochette.remaining)}`
        : `Reste ${formatAmount(props.pochette.remaining)}`
)
</script>

<style scoped>
.usage {
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-size: var(--text-note);

    .amounts {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 4px 12px;
    }

    .over {
        color: var(--color-error);
    }
}
</style>
