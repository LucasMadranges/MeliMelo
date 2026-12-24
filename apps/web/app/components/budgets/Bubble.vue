<template>
    <span class="bubble" :class="{ over: isOver }" aria-hidden="true">
        <CircleAlert v-if="isOver" :size="28" />
        <span
            v-else
            class="level"
            :style="[`height: ${level}%; background-color: ${pochette.color}`]"
        ></span>
    </span>
</template>

<script setup lang="ts">
import { CircleAlert } from '@lucide/vue'
import type { PochetteUsage } from '~/utils/budget.type'

const props = defineProps<{
    pochette: PochetteUsage
}>()

const isOver = computed(() => props.pochette.remaining < 0)

const level = computed(
    () => (props.pochette.remaining / props.pochette.amount) * 100
)
</script>

<style scoped>
.bubble {
    display: flex;
    align-items: flex-end;
    flex-shrink: 0;

    border-radius: var(--radius-round);
    background-color: var(--color-soft);
    overflow: hidden;
    width: 72px;
    height: 72px;

    .level {
        width: 100%;
        transition: height 400ms ease-out;
    }

    &.over {
        align-items: center;
        justify-content: center;
        border: 2px solid var(--color-error);
        background-color: var(--color-rose-soft);
        color: var(--color-error);
    }
}
</style>
