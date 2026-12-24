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
                    <span class="name">{{ part.name }}</span>
                    <strong>{{ formatAmount(part.total) }}</strong>
                    <span class="share">{{ part.share }} %</span>
                </div>

                <UiProgressBar
                    :value="part.total"
                    :max="highest"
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

const highest = computed(() =>
    Math.max(...props.types.map((type) => type.total))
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
    gap: 20px;

    .ring {
        position: relative;
        width: 184px;

        svg {
            display: block;
            width: 100%;
        }

        circle {
            fill: none;
            stroke-width: 5;
            pointer-events: stroke;
            animation: draw 500ms ease-out;
        }

        .total {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;

            position: absolute;
            inset: 0;
            pointer-events: none;
            color: var(--color-text-soft);
            font-size: var(--text-note);

            strong {
                color: var(--color-black);
                font-family: var(--font-montserrat);
                font-size: var(--text-secondary-header);
                font-weight: 600;
            }
        }
    }

    ul {
        display: flex;
        flex-direction: column;
        gap: 20px;
        list-style: none;
        width: 100%;
    }

    li {
        display: flex;
        flex-direction: column;
        gap: 8px;

        .legend {
            display: flex;
            gap: 8px;
        }

        .name {
            flex: 1;
            overflow-wrap: anywhere;
        }

        strong {
            font-weight: 500;
            white-space: nowrap;
        }

        .share {
            color: var(--color-text-soft);
            min-width: 44px;
            text-align: right;
        }
    }
}

@keyframes draw {
    from {
        stroke-dasharray: 0 100;
    }
}
</style>
