<template>
    <component
        :is="clickable ? 'button' : 'div'"
        :type="clickable ? 'button' : undefined"
        class="card"
    >
        <slot />
    </component>
</template>

<script setup lang="ts">
defineProps<{
    clickable?: boolean
}>()
</script>

<style scoped>
.card {
    display: flex;
    flex-direction: column;
    gap: 12px;

    border: none;
    border-radius: var(--radius-card);
    background-color: var(--color-card);
    padding: 16px;
    width: 100%;
    text-align: left;
}

button.card {
    cursor: pointer;
}
</style>
