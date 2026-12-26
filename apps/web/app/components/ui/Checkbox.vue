<template>
    <label>
        <input v-model="checked" type="checkbox" />
        <slot />
    </label>
</template>

<script setup lang="ts">
const checked = defineModel<boolean>({ required: true })
</script>

<style scoped>
label {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 0;
    min-width: 0;
    min-height: 48px;
    cursor: pointer;
}

input {
    appearance: none;
    flex-shrink: 0;
    border: 1.75px solid var(--color-text-soft);
    border-radius: var(--radius-round);
    width: 28px;
    height: 28px;
    cursor: pointer;

    /* Icône Check de Lucide */
    &:checked {
        border-color: var(--color-lagoon);
        background: var(--color-lagoon)
            url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'/%3E%3C/svg%3E")
            no-repeat center;
    }
}
</style>
