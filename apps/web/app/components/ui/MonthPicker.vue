<template>
    <UiPeriodPicker
        :title="formatMonth(period.month)"
        :details="formatPeriod(period.start, period.end)"
        previous-label="Mois précédent"
        next-label="Mois suivant"
        @previous="emit('change', shiftMonth(period.month, -1))"
        @next="emit('change', shiftMonth(period.month, 1))"
    />
</template>

<script setup lang="ts">
import type { Suivi } from '~/utils/budget.type'

defineProps<{
    period: Suivi['period']
}>()

const emit = defineEmits<{
    change: [month: string]
}>()
</script>
