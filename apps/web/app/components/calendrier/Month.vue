<template>
    <div class="month">
        <span
            v-for="(name, index) in weekdays"
            :key="index"
            class="weekday"
            aria-hidden="true"
        >
            {{ name }}
        </span>

        <button
            v-for="day in days"
            :key="day"
            type="button"
            :class="{
                other: !day.startsWith(month),
                today: day === today,
                selected: day === selected,
            }"
            :aria-pressed="day === selected"
            :aria-label="getLabel(day)"
            @click="emit('select', day)"
        >
            <span class="number">{{ Number(day.slice(8)) }}</span>
            <span class="dots">
                <span
                    v-for="color in getDots(items.get(day) ?? [], colors)"
                    :key="color"
                    :style="{ backgroundColor: color }"
                ></span>
            </span>
        </button>
    </div>
</template>

<script setup lang="ts">
import { formatDayTitle, getDots } from '~/utils/calendrier'
import type { DayItem } from '~/utils/calendrier.type'

const props = defineProps<{
    month: string
    days: string[]
    today: string
    selected: string
    items: Map<string, DayItem[]>
    colors: Map<number, string>
}>()

const emit = defineEmits<{
    select: [day: string]
}>()

const weekdays = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

const getLabel = (day: string) => {
    const count = props.items.get(day)?.length ?? 0

    return `${formatDayTitle(day)}${count ? `, ${plural(count, 'élément')}` : ''}`
}
</script>

<style scoped>
.month {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));

    border-radius: var(--radius-card);
    background-color: var(--color-card);
    padding: 12px 8px 8px;
}

.weekday {
    color: var(--color-text-soft);
    font-size: var(--text-caption);
    font-weight: 500;
    text-align: center;
}

button {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;

    border: none;
    background: none;
    padding: 4px 0 2px;
    min-height: 48px;
    cursor: pointer;

    &.other {
        color: var(--color-text-soft);
        opacity: 0.6;
    }

    &.today .number {
        box-shadow: inset 0 0 0 1.5px var(--color-black);
    }

    &.selected {
        opacity: 1;

        .number {
            background-color: var(--color-black);
            color: white;
            font-weight: 500;
        }
    }
}

.number {
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-round);
    width: 36px;
    height: 36px;
}

.dots {
    display: flex;
    gap: 3px;
    height: 5px;

    span {
        border-radius: var(--radius-round);
        width: 5px;
        height: 5px;
    }
}
</style>
