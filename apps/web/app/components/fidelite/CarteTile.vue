<template>
    <NuxtLink :to="`/fidelite/${carte.id}`" :style="getCarteStyle(carte.color)">
        <strong>{{ carte.name }}</strong>
        <span class="bottom">
            {{ carte.owner ?? 'Les deux' }}
            <Heart
                v-if="carte.favorite"
                :size="16"
                fill="currentColor"
                aria-label="Favori"
            />
        </span>
    </NuxtLink>
</template>

<script setup lang="ts">
import { Heart } from '@lucide/vue'
import { getCarteStyle } from '~/utils/fidelite'
import type { Carte } from '~/utils/fidelite.type'

defineProps<{
    carte: Carte
}>()
</script>

<style scoped>
a {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 12px;

    border-radius: var(--radius-card);
    padding: 16px;
    min-width: 0;
    min-height: 112px;
    overflow-wrap: anywhere;
    text-decoration: none;

    strong {
        font-family: var(--font-montserrat);
        font-weight: 600;
    }

    .bottom {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: var(--text-note);
    }

    svg {
        flex-shrink: 0;
    }
}
</style>
