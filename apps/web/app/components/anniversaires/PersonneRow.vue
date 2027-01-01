<template>
    <NuxtLink :to="`/anniversaires/${personne.id}`">
        <UiAvatar
            :person="{ firstName: personne.name, photoId: personne.photoId }"
            :size="44"
            :class="{ linked: personne.userId }"
        />
        <span class="text">
            <strong>{{ personne.name }}</strong>
            <span class="details">{{ details }}</span>
        </span>
        <slot />
    </NuxtLink>
</template>

<script setup lang="ts">
import type { Personne } from '~/utils/anniversaires.type'

defineProps<{
    personne: Personne
    details: string
}>()
</script>

<style scoped>
a {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 0;
    color: var(--color-black);
    text-decoration: none;

    .linked {
        background-color: var(--color-lagoon-soft);
    }

    .text {
        flex: 1;
        display: flex;
        flex-direction: column;
        min-width: 0;
        overflow-wrap: anywhere;
    }

    strong {
        font-weight: 500;
    }

    .details {
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }
}
</style>
