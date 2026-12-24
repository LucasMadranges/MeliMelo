<template>
    <nav aria-label="Chats">
        <NuxtLink
            v-for="chat in chats"
            :key="chat.id"
            :to="`/animaux/${chat.id}/${tab}`"
            :class="{ active: chat.id === currentId }"
            :aria-current="chat.id === currentId || undefined"
        >
            <span class="photo">
                <img
                    v-if="chat.photoId"
                    :src="getPhotoUrl(chat.photoId)"
                    alt=""
                />
                <Cat v-else :size="28" />
            </span>
            <span class="name">{{ chat.name }}</span>
        </NuxtLink>

        <button type="button" @click="emit('add')">
            <span class="photo add"><Plus :size="24" /></span>
            <span class="name">Ajouter</span>
        </button>
    </nav>
</template>

<script setup lang="ts">
import { Cat, Plus } from '@lucide/vue'
import type { Chat } from '~/utils/animaux.type'

defineProps<{
    chats: Chat[]
    currentId: number
    tab: string
}>()

const emit = defineEmits<{
    add: []
}>()
</script>

<style scoped>
nav {
    display: flex;
    gap: 16px;
    margin: 0 -24px;
    padding: 0 20px;
    overflow-x: auto;
    scrollbar-width: none;

    a,
    button {
        display: flex;
        flex-direction: column;
        align-items: center;
        flex-shrink: 0;
        gap: 6px;

        border: none;
        background: none;
        width: 64px;
        color: var(--color-black);
        font-size: var(--text-note);
        line-height: inherit;
        text-decoration: none;
        cursor: pointer;

        &:focus-visible {
            outline-offset: -2px;
        }
    }

    .photo {
        display: flex;
        align-items: center;
        justify-content: center;

        border-radius: var(--radius-round);
        background-color: var(--color-card);
        width: 56px;
        height: 56px;
        overflow: hidden;

        img {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }
    }

    .add {
        border: 1.5px dashed var(--color-black);
        background: none;
    }

    .active {
        font-weight: 500;

        .photo {
            border: 3px solid var(--color-black);
        }
    }

    .name {
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
}
</style>
