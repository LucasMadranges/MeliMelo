<template>
    <div class="servings">
        <Users :size="20" />
        <strong aria-live="polite">{{ plural(servings, 'personne') }}</strong>

        <button
            type="button"
            aria-label="Une personne de moins"
            :disabled="disabled || servings <= 1"
            @click="servings--"
        >
            <Minus :size="20" />
        </button>
        <button
            type="button"
            aria-label="Une personne de plus"
            :disabled="disabled || servings >= 50"
            @click="servings++"
        >
            <Plus :size="20" />
        </button>
    </div>
</template>

<script setup lang="ts">
import { Minus, Plus, Users } from '@lucide/vue'
import { plural } from '~/utils/fitness'

defineProps<{
    disabled?: boolean
}>()

const servings = defineModel<number>({ required: true })
</script>

<style scoped>
.servings {
    display: flex;
    align-items: center;
    gap: 12px;

    border-radius: var(--radius-card);
    background-color: var(--color-card);
    padding: 8px 8px 8px 16px;

    strong {
        flex: 1;
        font-weight: 500;
    }

    button {
        display: flex;
        border: none;
        border-radius: var(--radius-round);
        background-color: var(--color-soft);
        padding: 12px;
        cursor: pointer;

        &:disabled {
            opacity: 0.4;
            cursor: default;
        }
    }
}
</style>
