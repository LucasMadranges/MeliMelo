<template>
    <span class="progress-bar">
        <span
            :style="[`width: ${width}%`, color && `background-color: ${color}`]"
        ></span>
    </span>
</template>

<script setup lang="ts">
const props = defineProps<{
    value: number
    max: number
    color?: string
}>()

const width = computed(() =>
    Math.min(100, Math.max(0, (props.value / props.max) * 100))
)
</script>

<style scoped>
.progress-bar {
    display: block;
    background-color: var(--color-soft);
    border-radius: var(--radius-round);
    overflow: hidden;
    width: 100%;
    height: 8px;

    span {
        display: block;
        background-color: var(--color-lagoon);
        border-radius: var(--radius-round);
        height: 100%;
        animation: fill 500ms ease-out;
        transition: width 400ms ease-out;
    }
}

@keyframes fill {
    from {
        width: 0;
    }
}
</style>
