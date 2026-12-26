<template>
    <component
        :is="href ? NuxtLink : 'button'"
        :to="href"
        :type="href ? undefined : 'button'"
        class="row"
    >
        <span class="icon">
            <img v-if="photoId" :src="getPhotoUrl(photoId)" alt="" />
            <component :is="icon" v-else :size="20" aria-hidden="true" />
        </span>

        <span class="text">
            <span class="name">{{ name }}</span>
            <span v-for="line in lines" :key="line" class="details">
                {{ line }}
            </span>
        </span>

        <span v-if="info" class="info" :class="{ late }">{{ info }}</span>
    </component>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import { NuxtLink } from '#components'

const props = withDefaults(
    defineProps<{
        icon: Component
        name: string
        details?: (string | null)[]
        info?: string | null
        late?: boolean
        photoId?: number | null
        href?: string
    }>(),
    { details: () => [], info: null, photoId: null, href: undefined }
)

const lines = computed(() => props.details.filter((line) => line !== null))
</script>

<style scoped>
.row {
    display: flex;
    align-items: center;
    gap: 12px;

    border: none;
    background: none;
    padding: 12px 0;
    width: 100%;
    color: var(--color-black);
    line-height: inherit;
    text-align: left;
    text-decoration: none;
    cursor: pointer;

    .icon {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;

        border-radius: var(--radius-round);
        background-color: var(--color-rose-soft);
        width: 44px;
        height: 44px;
        overflow: hidden;

        img {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }
    }

    .text {
        flex: 1;
        display: flex;
        flex-direction: column;
        min-width: 0;
        overflow-wrap: anywhere;
    }

    .name {
        font-weight: 500;
    }

    .details {
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }

    .info {
        max-width: 40%;
        font-size: var(--text-note);
        font-weight: 500;
        text-align: right;

        &.late {
            color: var(--color-error);
        }
    }
}
</style>
