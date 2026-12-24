<template>
    <button type="button">
        <span class="line">
            <span
                v-if="color"
                class="dot"
                :style="[`background-color: ${color}`]"
            ></span>
            <span class="name">{{ name }}</span>
            <span class="amount">{{ amount }}</span>
        </span>

        <span v-if="$slots.default" class="details">
            <slot />
        </span>
    </button>
</template>

<script setup lang="ts">
defineProps<{
    name: string
    amount?: string
    color?: string
}>()
</script>

<style scoped>
button {
    display: flex;
    flex-direction: column;
    gap: 6px;

    border: 1px solid var(--color-border);
    border-radius: 12px;
    background-color: white;
    color: var(--color-black);
    padding: 14px 12px;
    width: 100%;
    font-family: var(--font-family);
    font-size: var(--text-normal);
    text-align: left;
    cursor: pointer;

    .line {
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
    }

    .dot {
        flex-shrink: 0;
        border-radius: 100px;
        width: 10px;
        height: 10px;
    }

    .name {
        flex: 1;
        overflow-wrap: anywhere;
        font-weight: 500;
    }

    .amount {
        white-space: nowrap;
    }

    .details {
        display: flex;
        flex-direction: column;
        gap: 6px;
        width: 100%;
        font-size: var(--text-note);
    }
}
</style>
