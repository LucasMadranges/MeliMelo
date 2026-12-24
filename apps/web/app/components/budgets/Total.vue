<template>
    <p>
        <span>{{ label }}</span>
        <strong>{{ formatAmount(amount) }}</strong>
    </p>
</template>

<script setup lang="ts">
defineProps<{
    label: string
    amount: number
}>()
</script>

<style scoped>
p {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 4px 12px;

    border-radius: var(--radius-card);
    background-color: var(--color-lagoon-soft);
    padding: 16px;

    span {
        font-weight: 500;
    }

    strong {
        font-family: var(--font-montserrat);
        font-size: var(--text-secondary-header);
        font-weight: 600;
    }
}
</style>
