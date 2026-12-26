<template>
    <div class="article">
        <UiCheckbox
            :model-value="article.checked"
            @update:model-value="emit('check', $event)"
        >
            <span class="name" :class="{ checked: article.checked }">
                {{ article.name }}
            </span>
            <strong>
                {{ formatQuantity(article.quantity, article.unit) }}
            </strong>
        </UiCheckbox>

        <button
            v-if="!article.checked"
            type="button"
            :aria-label="`Modifier ${article.name}`"
            @click="emit('edit')"
        >
            <Pencil :size="16" />
        </button>
    </div>
</template>

<script setup lang="ts">
import { Pencil } from '@lucide/vue'
import type { Article } from '~/utils/courses.type'
import { formatQuantity } from '~/utils/recettes'

defineProps<{
    article: Article
}>()

const emit = defineEmits<{
    check: [checked: boolean]
    edit: []
}>()
</script>

<style scoped>
.article {
    display: flex;
    align-items: center;

    .name {
        flex: 1;
        min-width: 0;
        overflow-wrap: anywhere;

        &.checked {
            color: var(--color-text-soft);
            text-decoration: line-through;

            & + strong {
                color: var(--color-text-soft);
                font-size: var(--text-note);
                font-weight: 400;
            }
        }
    }

    strong {
        flex-shrink: 0;
        font-weight: 500;
    }

    /* La marge négative aligne le crayon sur le bord, avec une zone de 44 px */
    button {
        display: flex;
        border: none;
        background: none;
        padding: 14px;
        margin-right: -14px;
        color: var(--color-text-soft);
        cursor: pointer;
    }
}
</style>
