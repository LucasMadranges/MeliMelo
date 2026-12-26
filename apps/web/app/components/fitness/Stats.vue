<template>
    <dl>
        <div v-for="stat in stats" :key="stat.label">
            <dd>{{ stat.value }}</dd>
            <dt>{{ stat.label }}</dt>
        </div>
    </dl>
</template>

<script setup lang="ts">
defineProps<{
    stats: { value: string | number; label: string }[]
}>()
</script>

<style scoped>
dl {
    display: flex;
    gap: 8px;

    div {
        flex: 1;
        display: flex;
        flex-direction: column;
        min-width: 0;

        border-radius: var(--radius-card);
        background-color: var(--color-card);
        padding: 16px 8px;
        text-align: center;
    }

    dd {
        font-family: var(--font-montserrat);
        font-size: var(--text-secondary-header);
        font-weight: 600;
        line-height: 1.3;
        white-space: nowrap;
    }

    dt {
        color: var(--color-text-soft);
        font-size: var(--text-caption);
    }
}
</style>
