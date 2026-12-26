<template>
    <div class="ring">
        <svg viewBox="0 0 200 200" aria-hidden="true">
            <circle cx="100" cy="100" r="90" />
            <circle
                class="value"
                cx="100"
                cy="100"
                r="90"
                pathLength="1"
                :stroke-dasharray="`${value} 1`"
            />
        </svg>
        <strong><slot /></strong>
    </div>
</template>

<script setup lang="ts">
defineProps<{
    // De 1 (plein) à 0 (vide)
    value: number
}>()
</script>

<style scoped>
.ring {
    position: relative;
    display: grid;
    place-items: center;
    width: min(220px, 60vw);

    svg {
        width: 100%;
        rotate: -90deg;
    }

    circle {
        fill: none;
        stroke: var(--color-border);
        stroke-width: 12;
    }

    .value {
        stroke: var(--color-lagoon);
        transition: stroke-dasharray 250ms linear;
    }

    strong {
        position: absolute;
        font-family: var(--font-montserrat);
        font-size: 56px;
        font-variant-numeric: tabular-nums;
    }
}
</style>
