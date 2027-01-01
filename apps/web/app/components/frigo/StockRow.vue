<template>
    <button type="button">
        <span class="text">
            <strong>{{ stock.name }}</strong>
            <span v-if="details" class="details" :class="{ urgent }">
                {{ details }}
            </span>
        </span>
        <strong class="quantity">
            {{ formatQuantity(stock.quantity, stock.unit) }}
        </strong>
    </button>
</template>

<script setup lang="ts">
import { describeExpiry, places } from '~/utils/frigo'
import type { Stock } from '~/utils/frigo.type'
import { getToday } from '~/utils/month'
import { formatQuantity } from '~/utils/recettes'

const props = defineProps<{
    stock: Stock
    urgent?: boolean
}>()

// L'endroit n'est utile que dans « À manger vite »
const details = computed(() => {
    const expiry = describeExpiry(props.stock.expiresOn, getToday())

    return props.urgent
        ? `${places[props.stock.place]} · ${expiry}`
        : expiry.charAt(0).toUpperCase() + expiry.slice(1)
})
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
    min-height: 48px;
    text-align: left;
    cursor: pointer;

    strong {
        font-weight: 500;
    }

    .text {
        flex: 1;
        display: flex;
        flex-direction: column;
        min-width: 0;
        overflow-wrap: anywhere;
    }

    .details {
        color: var(--color-text-soft);
        font-size: var(--text-note);

        &.urgent {
            color: var(--color-error);
        }
    }

    .quantity {
        flex-shrink: 0;
    }
}
</style>
