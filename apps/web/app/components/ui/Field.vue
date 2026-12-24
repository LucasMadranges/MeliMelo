<template>
    <label :class="{ invalid }">
        <span>{{ label }}</span>
        <slot />
    </label>
</template>

<script setup lang="ts">
defineProps<{
    label: string
    invalid?: boolean
}>()
</script>

<style scoped>
label {
    display: flex;
    flex-direction: column;
    gap: 8px;

    span {
        font-size: var(--text-note);
        font-weight: 500;
    }

    :slotted(input),
    :slotted(select),
    :slotted(textarea) {
        border: 1px solid var(--color-border);
        border-radius: var(--radius-field);
        background-color: var(--color-card);
        padding: 12px 16px;
        width: 100%;
        height: 56px;
    }

    :slotted(textarea) {
        height: auto;
        resize: vertical;
    }

    /* Flèche ChevronDown de Lucide, alignée sur la marge du champ */
    :slotted(select) {
        appearance: none;
        background: var(--color-card)
            url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='%231f1a14' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")
            no-repeat right 16px center;
        padding-right: 48px;
    }

    /* Safari sur iPhone élargit ces champs au-delà de l'écran */
    :slotted(input[type='date']),
    :slotted(input[type='time']) {
        appearance: none;
        min-width: 0;
        max-width: 100%;
    }

    :slotted(input)::-webkit-date-and-time-value {
        text-align: left;
    }

    :slotted(input[type='color']) {
        padding: 8px;
    }

    &.invalid :slotted(input) {
        border: 2px solid var(--color-error);
    }
}
</style>
