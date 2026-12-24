<template>
    <section>
        <div class="header">
            <div>
                <component :is="level">{{ title }}</component>
                <span v-if="total">{{ total }}</span>
            </div>

            <button v-if="canAdd" type="button" @click="emit('add')">
                <Plus :size="20" />
                Ajouter
            </button>
        </div>

        <p v-if="error" class="error" role="alert">
            Chargement impossible, réessaie plus tard
        </p>
        <p v-else-if="isEmpty">{{ emptyText }}</p>

        <slot />
    </section>
</template>

<script setup lang="ts">
import { Plus } from '@lucide/vue'

withDefaults(
    defineProps<{
        title: string
        emptyText: string
        isEmpty: boolean
        level?: 'h1' | 'h2'
        total?: string
        error?: unknown
        canAdd?: boolean
    }>(),
    { level: 'h1', total: undefined, error: undefined, canAdd: true }
)

const emit = defineEmits<{
    add: []
}>()
</script>

<style scoped>
section {
    display: flex;
    flex-direction: column;
    gap: 12px;

    .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;

        button {
            display: flex;
            align-items: center;
            gap: 4px;

            border: none;
            border-radius: 100px;
            background-color: var(--color-black);
            color: white;
            padding: 11px 16px;
            font-family: var(--font-family);
            font-size: var(--text-normal);
            cursor: pointer;
        }
    }

    .error {
        color: var(--color-error);
    }
}
</style>
