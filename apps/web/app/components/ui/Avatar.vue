<template>
    <span class="avatar" :style="{ '--size': `${size}px` }" aria-hidden="true">
        <img v-if="person.photoId" :src="getPhotoUrl(person.photoId)" alt="" />
        <template v-else>
            {{ person.firstName.charAt(0).toUpperCase() }}
        </template>
    </span>
</template>

<script setup lang="ts">
defineProps<{
    person: { firstName: string; photoId: number | null }
    size: number
}>()
</script>

<style scoped>
.avatar {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;

    border-radius: var(--radius-round);
    background-color: var(--color-amber-soft);
    width: var(--size);
    height: var(--size);
    overflow: hidden;
    font-family: var(--font-montserrat);
    font-size: calc(var(--size) * 0.38);
    font-weight: 600;

    img {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }
}
</style>
