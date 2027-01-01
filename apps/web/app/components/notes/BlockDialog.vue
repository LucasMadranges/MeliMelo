<template>
    <UiDialog v-model:open="open" title="Ajouter">
        <div class="blocks">
            <button
                v-for="{ type, label, icon } in blocks"
                :key="type"
                type="button"
                @click="emit('choose', type)"
            >
                <component :is="icon" :size="22" />
                {{ label }}
            </button>
        </div>
    </UiDialog>
</template>

<script setup lang="ts">
import { blocks, type BlockType } from './blocks.type'

const open = defineModel<boolean>('open', { required: true })

const emit = defineEmits<{
    choose: [type: BlockType]
}>()
</script>

<style scoped>
.blocks {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;

    button {
        display: flex;
        align-items: center;
        gap: 12px;

        border: none;
        border-radius: var(--radius-card);
        background-color: var(--color-card);
        padding: 14px;
        min-height: 52px;
        font-size: var(--text-note);
        font-weight: 500;
        text-align: left;
        cursor: pointer;
    }
}
</style>
