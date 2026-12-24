<template>
    <div class="progress-bar">
        <span
            :style="[`width: ${width}%`, color && `background-color: ${color}`]"
        ></span>
    </div>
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
    background-color: var(--color-gray);
    border-radius: 100px;
    overflow: hidden;
    width: 100%;
    height: 6px;

    span {
        display: block;
        background-color: var(--color-black);
        border-radius: 100px;
        height: 100%;
    }
}
</style>
