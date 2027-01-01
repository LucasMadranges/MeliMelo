<template>
    <div class="idee">
        <component
            :is="canBuy ? UiCheckbox : 'div'"
            class="main"
            :model-value="canBuy ? idee.boughtFor !== null : undefined"
            @update:model-value="emit('buy', $event)"
        >
            <span class="text">
                <span :class="{ soft: canBuy && idee.boughtFor !== null }">
                    {{ idee.text }}
                </span>
                <span v-if="details" class="soft details">{{ details }}</span>
            </span>
        </component>

        <button
            type="button"
            :aria-label="`Modifier ${idee.text}`"
            @click="emit('edit')"
        >
            <Pencil :size="16" />
        </button>
    </div>
</template>

<script setup lang="ts">
import { Pencil } from '@lucide/vue'
import { UiCheckbox } from '#components'
import type { Idee } from '~/utils/anniversaires.type'

const props = defineProps<{
    idee: Idee
    // Cadeau à cocher une fois acheté
    canBuy?: boolean
}>()

const emit = defineEmits<{
    buy: [bought: boolean]
    edit: []
}>()

const details = computed(() => {
    const { idee, canBuy } = props

    return [
        idee.isOffered ? idee.boughtFor : '',
        canBuy && idee.boughtFor !== null ? 'Acheté' : '',
        canBuy && idee.isWish ? 'Son envie' : '',
        idee.details,
    ]
        .filter(Boolean)
        .join(' · ')
})
</script>

<style scoped>
.idee {
    display: flex;
    align-items: center;

    .main {
        flex: 1;
        min-width: 0;
        padding: 10px 0;
    }

    .text {
        flex: 1;
        display: flex;
        flex-direction: column;
        min-width: 0;
        overflow-wrap: anywhere;
    }

    .soft {
        color: var(--color-text-soft);
    }

    .details {
        font-size: var(--text-note);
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
