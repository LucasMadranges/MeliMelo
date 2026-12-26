<template>
    <ol>
        <li v-for="(day, index) in bars" :key="index">
            <span aria-hidden="true">{{ day.minutes || '' }}</span>
            <span
                class="bar"
                :class="{ empty: !day.minutes }"
                :style="[`height: ${day.height}px`]"
            ></span>
            <span aria-hidden="true">{{ day.name.charAt(0) }}</span>
            <span class="hidden">{{ day.name }} : {{ day.minutes }} min</span>
        </li>
    </ol>
</template>

<script setup lang="ts">
const HEIGHT = 96
const names = [
    'Lundi',
    'Mardi',
    'Mercredi',
    'Jeudi',
    'Vendredi',
    'Samedi',
    'Dimanche',
]

const props = defineProps<{
    // En secondes, du lundi au dimanche
    days: number[]
}>()

const bars = computed(() => {
    const max = Math.max(...props.days, 1)

    return props.days.map((seconds, index) => ({
        name: names[index]!,
        // Une activité très courte se voit quand même
        minutes: seconds ? Math.max(1, Math.round(seconds / 60)) : 0,
        height: Math.max(6, (seconds / max) * HEIGHT),
    }))
})
</script>

<style scoped>
ol {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    list-style: none;

    li {
        flex: 1;
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        color: var(--color-text-soft);
        font-size: var(--text-caption);
    }

    .bar {
        border-radius: 6px;
        background-color: var(--color-lagoon);
        width: 100%;
        max-width: 28px;
        transition: height 300ms ease-out;

        &.empty {
            background-color: var(--color-soft);
        }
    }

    .hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
    }
}
</style>
