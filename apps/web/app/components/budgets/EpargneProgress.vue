<template>
    <span v-if="epargne.goal" class="progress">
        <span>Objectif : {{ formatAmount(epargne.goal) }}</span>
        <UiProgressBar :value="epargne.saved" :max="epargne.goal" />
    </span>
</template>

<script setup lang="ts">
import type { Epargne } from '~/utils/budget.type'

defineProps<{
    epargne: Pick<Epargne, 'goal' | 'saved'>
}>()
</script>

<style scoped>
.progress {
    display: flex;
    flex-direction: column;
    gap: 8px;
}
</style>
