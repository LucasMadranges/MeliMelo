<template>
    <component
        :is="link ? NuxtLink : 'button'"
        :to="link"
        :type="link ? undefined : 'button'"
        class="row"
    >
        <span
            v-if="item.type === 'autre'"
            class="icon"
            :class="item.autre.kind"
        >
            <component
                :is="icons[item.autre.kind]"
                :size="20"
                aria-hidden="true"
            />
        </span>
        <span v-else class="bar">
            <span :style="{ backgroundColor: calendrier?.color }"></span>
        </span>

        <span class="text">
            <span class="name">{{ title }}</span>
            <span v-if="details" class="details">{{ details }}</span>
        </span>

        <Repeat
            v-if="item.type === 'evenement' && item.evenement.isRecurring"
            class="repeat"
            :size="18"
            aria-label="Se répète"
        />
        <span v-if="info" class="info">{{ info }}</span>
    </component>
</template>

<script setup lang="ts">
import { Cake, Cat, Repeat, Utensils } from '@lucide/vue'
import { NuxtLink } from '#components'
import { getTimeInfo } from '~/utils/calendrier'
import type { Calendrier, DayItem } from '~/utils/calendrier.type'

const props = defineProps<{
    item: DayItem
    day: string
    calendrier?: Calendrier
    // Page ouverte par un événement, sinon c'est un bouton
    path?: string
}>()

const icons = { anniversaire: Cake, chat: Cat, repas: Utensils }

const link = computed(() =>
    props.item.type === 'autre' ? props.item.autre.path : props.path
)

const title = computed(() =>
    props.item.type === 'autre'
        ? props.item.autre.title
        : props.item.evenement.title
)

const details = computed(() =>
    props.item.type === 'autre'
        ? props.item.autre.details
        : [props.calendrier?.name, props.item.evenement.place]
              .filter(Boolean)
              .join(' · ')
)

const info = computed(() => {
    if (props.item.type === 'evenement') {
        return getTimeInfo(props.item.evenement, props.day)
    }

    return props.item.time && formatTime(props.item.time)
})
</script>

<style scoped>
.row {
    display: flex;
    align-items: center;
    gap: 12px;

    border: none;
    background: none;
    padding: 10px 0;
    width: 100%;
    color: var(--color-black);
    line-height: inherit;
    text-align: left;
    text-decoration: none;
    cursor: pointer;
}

.icon,
.bar {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    border-radius: var(--radius-round);
    width: 36px;
    height: 36px;
}

.anniversaire {
    background-color: var(--color-rose-soft);
}

.chat {
    background-color: var(--color-lagoon-soft);
}

.repas {
    background-color: var(--color-amber-soft);
}

.bar span {
    border-radius: var(--radius-round);
    width: 4px;
    height: 100%;
}

.text {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow-wrap: anywhere;
}

.name {
    font-weight: 500;
}

.details {
    color: var(--color-text-soft);
    font-size: var(--text-note);
}

.repeat {
    color: var(--color-text-soft);
}

.info {
    flex-shrink: 0;
    font-size: var(--text-note);
    font-weight: 500;
}
</style>
