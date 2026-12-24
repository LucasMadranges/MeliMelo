<template>
    <UiCard :clickable="clickable">
        <span class="line">
            <span class="name">{{ epargne.name }}</span>
            <strong>{{ formatShortAmount(epargne.saved) }}</strong>
        </span>

        <UiProgressBar
            v-if="epargne.goal"
            :value="epargne.saved"
            :max="epargne.goal"
        />

        <span class="line details">
            <span>
                {{
                    epargne.goal
                        ? `Objectif : ${formatShortAmount(epargne.goal)}`
                        : 'Sans objectif'
                }}
            </span>
            <span><slot /></span>
        </span>
    </UiCard>
</template>

<script setup lang="ts">
import type { Epargne } from '~/utils/budget.type'

defineProps<{
    epargne: Pick<Epargne, 'name' | 'goal' | 'saved'>
    clickable?: boolean
}>()
</script>

<style scoped>
.line {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 4px 12px;

    .name {
        font-weight: 500;
        overflow-wrap: anywhere;
    }

    strong {
        font-family: var(--font-montserrat);
        font-size: var(--text-secondary-header);
        font-weight: 600;
    }

    &.details {
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }
}
</style>
