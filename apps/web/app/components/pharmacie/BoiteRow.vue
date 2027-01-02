<template>
    <div class="boite">
        <button type="button" class="text" @click="emit('edit')">
            <strong>{{ amount }}</strong>
            <span v-if="expiry" :class="{ urgent: isUrgent(boite, today) }">
                {{ expiry }}
            </span>
        </button>

        <template v-if="boite.quantity !== null">
            <button
                type="button"
                class="round"
                aria-label="Moins"
                :disabled="loading"
                @click="emit('change', boite.quantity - 1)"
            >
                <Minus :size="20" />
            </button>
            <button
                type="button"
                class="round"
                aria-label="Plus"
                :disabled="loading"
                @click="emit('change', boite.quantity + 1)"
            >
                <Plus :size="20" />
            </button>
        </template>
    </div>
</template>

<script setup lang="ts">
import { Minus, Plus } from '@lucide/vue'
import { getToday } from '~/utils/month'
import { describeExpiry, formatContent, isUrgent } from '~/utils/pharmacie'
import type { Boite, MedicamentUnit } from '~/utils/pharmacie.type'

const props = defineProps<{
    boite: Boite
    unit: MedicamentUnit
    loading: boolean
}>()

const emit = defineEmits<{
    change: [quantity: number]
    edit: []
}>()

const today = getToday()
const amount = computed(
    () => formatContent(props.boite.quantity, props.unit) || 'Une boîte'
)
const expiry = computed(() => describeExpiry(props.boite.expiresOn, today))
</script>

<style scoped>
.boite {
    display: flex;
    align-items: center;
    gap: 12px;

    border-radius: var(--radius-card);
    background-color: var(--color-card);
    padding: 12px 8px 12px 16px;

    button {
        border: none;
        cursor: pointer;
    }

    .text {
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: center;

        background: none;
        padding: 0;
        min-width: 0;
        min-height: 44px;
        line-height: inherit;
        text-align: left;

        strong {
            font-weight: 500;
        }

        span {
            color: var(--color-text-soft);
            font-size: var(--text-note);

            &.urgent {
                color: var(--color-error);
            }
        }
    }

    .round {
        display: flex;
        border-radius: var(--radius-round);
        background-color: var(--color-soft);
        padding: 12px;

        &:disabled {
            opacity: 0.4;
            cursor: default;
        }
    }
}
</style>
