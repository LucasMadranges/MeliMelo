<template>
    <div>
        <div class="top">
            <UiMonthPicker
                v-if="period"
                :period="period"
                @change="emit('changeMonth', $event)"
            />
            <slot name="top" />
        </div>

        <div class="content">
            <slot />
        </div>
    </div>
</template>

<script setup lang="ts">
import type { Suivi } from '~/utils/budget.type'

defineProps<{
    period?: Suivi['period']
}>()

const emit = defineEmits<{
    changeMonth: [month: string]
}>()
</script>

<style scoped>
.top {
    display: flex;
    flex-direction: column;
    gap: 24px;

    background-color: var(--color-primary);
    border-bottom-left-radius: var(--radius-panel);
    border-bottom-right-radius: var(--radius-panel);
    padding: 20px var(--page-margin) 24px;

    &:empty {
        padding-top: 0;
    }
}

.content {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: 24px var(--page-margin) var(--bottom-margin);
}
</style>
