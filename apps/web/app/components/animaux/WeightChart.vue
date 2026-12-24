<template>
    <figure>
        <svg
            :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
            role="img"
            :aria-label="`Courbe de poids de ${chat.name}`"
        >
            <g v-for="weight in chart.weightTicks" :key="`kg-${weight}`">
                <line
                    class="grid"
                    :x1="LEFT"
                    :x2="WIDTH - RIGHT"
                    :y1="getY(weight * 1000)"
                    :y2="getY(weight * 1000)"
                />
                <text
                    :x="LEFT - 10"
                    :y="getY(weight * 1000) + 4"
                    text-anchor="end"
                >
                    {{ weight }}
                </text>
            </g>

            <text
                v-for="age in chart.ageTicks"
                :key="`mois-${age}`"
                :x="getX(age)"
                :y="HEIGHT - 4"
                text-anchor="middle"
            >
                {{ age }}
            </text>

            <polyline class="reference" :points="toLine(chart.reference)" />
            <polyline class="weight" :points="toLine(chart.points)" />

            <circle
                v-for="point in chart.points"
                :key="point.age"
                :cx="getX(point.age)"
                :cy="getY(point.weight)"
                r="5"
            >
                <title>{{ formatWeight(point.weight) }}</title>
            </circle>
        </svg>

        <figcaption>
            <span><i class="weight"></i>{{ chat.name }} (kg)</span>
            <span v-if="chart.reference.length">
                <i class="reference"></i>Référence
            </span>
            <span class="unit">Âge en mois</span>
        </figcaption>
    </figure>
</template>

<script setup lang="ts">
import type { Chat, Pesee } from '~/utils/animaux.type'

const props = defineProps<{
    chat: Chat
    pesees: Pesee[]
}>()

const WIDTH = 310
const HEIGHT = 212
const LEFT = 24
const RIGHT = 10
const TOP = 10
const BOTTOM = 30

const chart = computed(() =>
    getWeightChart(props.chat.birthDate, props.chat.idealWeight, props.pesees)
)

const getX = (age: number) => {
    const { start, end } = chart.value

    return LEFT + ((age - start) / (end - start)) * (WIDTH - LEFT - RIGHT)
}

const getY = (weight: number) => {
    const { min, max } = chart.value
    const height = HEIGHT - TOP - BOTTOM

    return TOP + height * (1 - (weight / 1000 - min) / (max - min))
}

const toLine = (points: { age: number; weight: number }[]) =>
    points.map(({ age, weight }) => `${getX(age)},${getY(weight)}`).join(' ')
</script>

<style scoped>
figure {
    display: flex;
    flex-direction: column;
    gap: 12px;

    svg {
        width: 100%;
        max-height: 340px;
    }

    text {
        fill: var(--color-text-soft);
        font-size: 12px;
    }

    .grid {
        stroke: var(--color-border);
    }

    polyline {
        fill: none;
        stroke-linecap: round;
        stroke-linejoin: round;

        &.weight {
            stroke: var(--color-lagoon);
            stroke-width: 2.5;
        }

        &.reference {
            stroke: var(--color-text-soft);
            stroke-width: 2;
            stroke-dasharray: 1 6;
        }
    }

    circle {
        fill: var(--color-lagoon);
        stroke: var(--color-card);
        stroke-width: 2;
    }

    figcaption {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 16px;
        color: var(--color-text-soft);
        font-size: var(--text-caption);

        span {
            display: flex;
            align-items: center;
            gap: 6px;
            overflow-wrap: anywhere;
        }

        i {
            flex-shrink: 0;
            border-top: 2.5px solid var(--color-lagoon);
            width: 16px;

            &.reference {
                border-top: 2px dotted var(--color-text-soft);
            }
        }

        .unit {
            margin-left: auto;
        }
    }
}
</style>
