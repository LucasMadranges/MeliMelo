<template>
    <UiCard v-if="weather && sky">
        <p class="now">
            <component :is="sky.icon" :size="32" aria-hidden="true" />
            <strong>{{ weather.temperature }}&nbsp;°C</strong>
            <span class="sky">{{ sky.label }}</span>
            <span class="updated"
                >Actualisé <span class="age">{{ formatAge(age) }}</span></span
            >
        </p>

        <ul>
            <li
                v-for="day in days"
                :key="day.date"
                :class="{ today: day.date === today, past: day.date < today }"
            >
                <span class="label">{{ day.label }}</span>
                <component
                    :is="day.sky.icon"
                    role="img"
                    :aria-label="day.sky.label"
                />
                <span class="max">{{ day.max }}°</span>
                <span class="min">{{ day.min }}°</span>
            </li>
        </ul>
    </UiCard>
</template>

<script setup lang="ts">
const { weather, today, age } = await useWeather()

const sky = computed(
    () => weather.value && getSky(weather.value.code, weather.value.isDay)
)
const days = computed(() =>
    weather.value?.days.map((day) => ({
        ...day,
        label: getDayLabel(day.date, today.value),
        sky: getSky(day.code, true),
    }))
)
</script>

<style scoped>
.now {
    display: flex;
    align-items: center;
    gap: 12px;

    strong {
        font-family: var(--font-montserrat);
        font-size: var(--text-secondary-header);
        font-weight: 600;
        white-space: nowrap;
    }

    .sky::first-letter {
        text-transform: uppercase;
    }

    .sky {
        display: block;
        flex: 1 0 auto;
    }

    /* Passe à la ligne avant le texte du ciel quand la place manque */
    .updated {
        flex: 0 1 auto;
        color: var(--color-text-soft);
        font-size: var(--text-mention);
        line-height: 14px;
        text-align: right;

        .age {
            white-space: nowrap;
        }
    }

    /* Très petit écran : la mention passe sous la température */
    @media (max-width: 359px) {
        flex-wrap: wrap;

        .sky {
            flex: 1 1 0;
        }

        .updated {
            flex-basis: 100%;
        }
    }
}

ul {
    display: flex;
    margin: 0;
    padding: 0;
    list-style: none;
}

li {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;

    border-radius: var(--radius-field);
    padding: 8px 0;
    min-width: 0;
    font-size: var(--text-note);

    .label {
        font-size: var(--text-caption);
        font-weight: 500;
    }

    .max {
        font-weight: 500;
    }

    .min {
        color: var(--color-text-soft);
    }

    &.today {
        background-color: var(--color-amber-soft);
    }

    &.past {
        color: var(--color-text-soft);
    }
}
</style>
