<template>
    <div class="types-chart">
        <div class="ring">
            <svg viewBox="0 0 42 42" aria-hidden="true">
                <circle
                    v-for="part in parts"
                    :key="part.id"
                    cx="21"
                    cy="21"
                    :r="RADIUS"
                    :stroke="part.color"
                    :stroke-dasharray="`${part.length} ${100 - part.length}`"
                    :stroke-dashoffset="25 - part.start"
                >
                    <title>{{ part.name }} : {{ part.share }} %</title>
                </circle>
            </svg>

            <div class="total">
                <strong>{{ formatAmount(sum) }}</strong>
                <span>dépensés</span>
            </div>
        </div>

        <ul>
            <li v-for="part in parts" :key="part.id">
                <div class="legend">
                    <span
                        class="dot"
                        :style="[`background-color: ${part.color}`]"
                    ></span>
                    <span class="name">{{ part.name }}</span>
                    <span>{{ formatAmount(part.total) }}</span>
                    <span class="share">{{ part.share }} %</span>
                </div>

                <UiProgressBar
                    :value="part.total"
                    :max="sum"
                    :color="part.color"
                />
            </li>
        </ul>
    </div>
</template>

<script setup lang="ts">
import type { TypeTotal } from '~/utils/budget.type'

const props = defineProps<{
    types: TypeTotal[]
}>()

// Avec ce rayon, le tour du cercle mesure 100
const RADIUS = 100 / (2 * Math.PI)
const GAP = 0.8

const sum = computed(() =>
    props.types.reduce((total, type) => total + type.total, 0)
)

const parts = computed(() => {
    const shares = getShares(props.types.map((type) => type.total))
    let start = 0

    return props.types.map((type, index) => {
        const length = (type.total / sum.value) * 100
        const gap = props.types.length > 1 ? Math.min(GAP, length / 2) : 0
        const part = {
            ...type,
            share: shares[index],
            start,
            length: length - gap,
        }

        start += length

        return part
    })
})
</script>

<style scoped>
.types-chart {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 18px;

    .ring {
        position: relative;
        width: 100%;
        max-width: 220px;

        svg {
            display: block;
            width: 100%;
        }

        circle {
            fill: none;
            stroke-width: 4;
            pointer-events: stroke;
        }

        .total {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;

            position: absolute;
            inset: 0;
            pointer-events: none;
            font-size: var(--text-note);

            strong {
                font-size: var(--text-secondary-subtitle);
                font-weight: 500;
            }
        }
    }

    ul {
        display: flex;
        flex-direction: column;
        gap: 12px;
        list-style: none;
        width: 100%;
    }

    li {
        display: flex;
        flex-direction: column;
        gap: 6px;

        .legend {
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .dot {
            flex-shrink: 0;
            border-radius: 100px;
            width: 10px;
            height: 10px;
        }

        .name {
            flex: 1;
            overflow-wrap: anywhere;
        }

        .share {
            min-width: 44px;
            text-align: right;
        }
    }
}
</style>
