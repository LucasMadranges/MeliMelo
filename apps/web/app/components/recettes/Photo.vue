<template>
    <span class="photo">
        <img v-if="photoId" :src="getPhotoUrl(photoId)" alt="" loading="lazy" />
        <UtensilsCrossed v-else :size="iconSize" />
    </span>
</template>

<script setup lang="ts">
import { UtensilsCrossed } from '@lucide/vue'

withDefaults(
    defineProps<{
        photoId: number | null
        iconSize?: number
    }>(),
    { iconSize: 20 }
)
</script>

<style scoped>
.photo {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    background-color: var(--color-amber-soft);
    overflow: hidden;

    img {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }
}
</style>
