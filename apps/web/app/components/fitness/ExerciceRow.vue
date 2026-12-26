<template>
    <button type="button">
        <FitnessFigure class="figure" :drawing="drawing" />

        <span class="text">
            <span class="name">{{ name }}</span>
            <span class="details">{{ details }}</span>
        </span>
    </button>
</template>

<script setup lang="ts">
defineProps<{
    name: string
    details: string
    drawing: string
}>()
</script>

<style scoped>
button {
    display: flex;
    align-items: center;
    gap: 12px;

    border: none;
    background: none;
    padding: 12px 0;
    width: 100%;
    min-width: 0;
    text-align: left;
    cursor: pointer;

    .figure {
        flex-shrink: 0;
        width: 70px;
    }

    .text {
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
}
</style>
