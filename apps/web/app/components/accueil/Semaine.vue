<template>
    <section v-if="items.length">
        <NuxtLink to="/calendrier" class="title">
            <h2>Cette semaine</h2>
            <ChevronRight :size="20" aria-hidden="true" />
        </NuxtLink>

        <ul>
            <li v-for="({ day, item }, index) in shown" :key="index">
                <span class="day" :class="{ today: day === today }">
                    <template v-if="day !== shown[index - 1]?.day">
                        <span class="label">{{ getDayLabel(day, today) }}</span>
                        <span class="number">{{ Number(day.slice(8)) }}</span>
                    </template>
                </span>
                <CalendrierDayRow
                    :item="item"
                    :day="day"
                    :calendrier="getCalendrier(item)"
                    :path="`/calendrier?jour=${day}`"
                />
            </li>
        </ul>

        <NuxtLink v-if="left" to="/calendrier" class="more">
            Voir {{ plural(left, 'autre') }}
            {{ left > 1 ? 'événements' : 'événement' }}
        </NuxtLink>
    </section>
</template>

<script setup lang="ts">
import { ChevronRight } from '@lucide/vue'
import { getSemaine } from '~/utils/calendrier'
import type { DayItem } from '~/utils/calendrier.type'

const MAX_ITEMS = 5

// Sans réponse, l'accueil s'affiche simplement sans ce bloc
const { page, today, days } = useSemaine()

const items = computed(() =>
    getSemaine(page.value.evenements, page.value.autres, days.value)
)
const shown = computed(() => items.value.slice(0, MAX_ITEMS))
const left = computed(() => items.value.length - shown.value.length)

const getCalendrier = (item: DayItem) =>
    item.type === 'evenement'
        ? page.value.calendriers.find(
              ({ id }) => id === item.evenement.calendrierId
          )
        : undefined
</script>

<style scoped>
section {
    border-radius: var(--radius-card);
    background-color: var(--color-card);
    padding: 4px 16px;
}

.title,
.more {
    display: flex;
    align-items: center;
    min-height: 44px;
    text-decoration: none;
}

.title {
    justify-content: space-between;
    color: var(--color-black);

    h2 {
        font-family: inherit;
        font-size: inherit;
        font-weight: 500;
    }
}

.more {
    justify-content: center;
    color: var(--color-lagoon);
    font-size: var(--text-note);
    font-weight: 500;
}

ul {
    margin: 0;
    padding: 0;
    list-style: none;
}

li {
    display: flex;
    align-items: center;
    gap: 12px;

    .row {
        flex: 1;
        min-width: 0;
    }
}

.day {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    border-radius: var(--radius-field);
    width: 40px;
    height: 44px;

    &.today:not(:empty) {
        background-color: var(--color-amber-soft);
    }

    .label {
        font-size: var(--text-caption);
        line-height: 16px;
    }

    .number {
        font-weight: 500;
        line-height: 20px;
    }
}
</style>
