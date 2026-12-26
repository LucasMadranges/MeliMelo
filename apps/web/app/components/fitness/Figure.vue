<template>
    <svg viewBox="0 0 200 160" aria-hidden="true">
        <path class="ground" d="M18 152H182" />
        <path v-if="figure.hasWall" class="ground" d="M66 30V152" />

        <path
            v-for="(shape, index) in figure.behind"
            :key="`behind-${index}`"
            :d="shape.path"
            :fill="shape.color"
        />

        <g
            :transform="`translate(${figure.head.x} ${figure.head.y}) rotate(${figure.head.angle})`"
            :fill="INK"
        >
            <circle v-if="figure.isFront" cy="-12" r="4.5" />
            <circle r="11.1" />
            <circle r="8.9" :fill="SKIN" />
            <path v-if="figure.isFront" :d="FRONT_HAIR" />
            <template v-else>
                <path :d="SIDE_HAIR" />
                <circle cx="-11" cy="-6" r="4.5" />
            </template>
        </g>

        <path
            v-for="(shape, index) in figure.front"
            :key="`front-${index}`"
            :d="shape.path"
            :fill="shape.color"
        />
    </svg>
</template>

<script setup lang="ts">
import { getFigure, INK, SKIN } from '~/utils/figure'

const FRONT_HAIR =
    'M-11 0C-12-9-6-12 0-12C6-12 12-9 11 0C7-2 4-4 2-7C-1-4-6-2-11 0Z'
const SIDE_HAIR =
    'M-10 1.5C-12-8-5-13 2-12C8-11.5 11-7 10-3C5-3 1-4-2-6C-3-2-5 1-10 1.5Z'
// Aller-retour entre les deux positions
const DURATION = 1800

const props = defineProps<{
    drawing: string
    animated?: boolean
}>()

// Sans animation, on montre la position d'effort
const time = ref(1)
const figure = computed(() => getFigure(props.drawing, time.value))
let frame = 0

const animate = (now: number) => {
    time.value = (1 - Math.cos((now / DURATION) * 2 * Math.PI)) / 2
    frame = requestAnimationFrame(animate)
}

onMounted(() => {
    const isReduced = matchMedia('(prefers-reduced-motion: reduce)').matches

    if (props.animated && !isReduced) frame = requestAnimationFrame(animate)
})
onUnmounted(() => cancelAnimationFrame(frame))
</script>

<style scoped>
svg {
    display: block;
    border-radius: var(--radius-field);
    background-color: var(--color-amber-soft);
    width: 100%;
}

.ground {
    stroke: #ecc58d;
    stroke-width: 2.5;
    stroke-linecap: round;
}
</style>
