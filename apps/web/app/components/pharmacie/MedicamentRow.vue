<template>
    <NuxtLink :to="`/pharmacie/${medicament.id}`">
        <span class="text">
            <strong>{{ medicament.name }}</strong>
            <span v-if="details" class="details" :class="{ urgent }">
                {{ details }}
            </span>
        </span>
        <strong class="quantity">{{ amount }}</strong>
    </NuxtLink>
</template>

<script setup lang="ts">
import { getToday } from '~/utils/month'
import { describeMedicament, formatContent, getTotal } from '~/utils/pharmacie'
import type { Medicament } from '~/utils/pharmacie.type'

const props = defineProps<{
    medicament: Medicament
    urgent?: boolean
}>()

const details = computed(() => describeMedicament(props.medicament, getToday()))
const amount = computed(() => {
    const { boites, unit } = props.medicament

    return boites.length ? formatContent(getTotal(boites), unit) : ''
})
</script>

<style scoped>
a {
    display: flex;
    align-items: center;
    gap: 12px;

    padding: 12px 0;
    min-height: 48px;
    color: var(--color-black);
    text-decoration: none;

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
