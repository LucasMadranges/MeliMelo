<template>
    <NuxtLink :to="`/recettes/plats/${plat.id}`">
        <RecettesPhoto class="photo" :photo-id="plat.photoId" :icon-size="32" />

        <span v-if="plat.favorite" class="favorite">
            <Heart :size="16" fill="currentColor" aria-label="Favori" />
        </span>

        <span class="text">
            <strong>{{ plat.name }}</strong>
            <span>{{ getTotalTime(plat) }}</span>
        </span>
    </NuxtLink>
</template>

<script setup lang="ts">
import { Heart } from '@lucide/vue'
import { getTotalTime } from '~/utils/recettes'
import type { Plat } from '~/utils/recettes.type'

defineProps<{
    plat: Plat
}>()
</script>

<style scoped>
a {
    position: relative;
    display: flex;
    flex-direction: column;

    border-radius: var(--radius-card);
    background-color: var(--color-card);
    color: var(--color-black);
    overflow: hidden;
    text-decoration: none;
    transition: scale 120ms ease-out;

    &:active {
        scale: 0.97;
    }
}

.photo {
    width: 100%;
    height: 120px;
}

.favorite {
    position: absolute;
    top: 8px;
    right: 8px;
    display: flex;
    border-radius: var(--radius-round);
    background-color: var(--color-card);
    padding: 8px;
    color: var(--color-error);
}

.text {
    display: flex;
    flex-direction: column;
    padding: 12px;
    font-size: var(--text-note);
    overflow-wrap: anywhere;

    strong {
        font-weight: 500;
    }

    span {
        color: var(--color-text-soft);
        font-size: var(--text-caption);
    }
}
</style>
