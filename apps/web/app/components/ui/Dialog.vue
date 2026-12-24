<template>
    <dialog
        ref="dialog"
        :aria-label="title"
        :style="[offset > 0 && `translate: 0 ${offset}px; transition: none`]"
        @close="open = false"
        @click.self="open = false"
    >
        <div class="content">
            <div
                class="top"
                @touchstart.passive="startDrag"
                @touchmove.prevent="drag"
                @touchend="endDrag"
                @touchcancel="offset = 0"
            >
                <span class="handle"></span>

                <div v-if="!hideTitle" class="title">
                    <h2>{{ title }}</h2>
                    <button
                        type="button"
                        aria-label="Fermer"
                        @click="open = false"
                    >
                        <X :size="20" />
                    </button>
                </div>
            </div>

            <slot />
        </div>
    </dialog>
</template>

<script setup lang="ts">
import { X } from '@lucide/vue'

defineProps<{
    title: string
    hideTitle?: boolean
}>()

const CLOSE_DISTANCE = 80

const open = defineModel<boolean>('open', { required: true })
const dialog = useTemplateRef('dialog')
const offset = ref(0)
let startY = 0

watch(open, (isOpen) => {
    if (isOpen) dialog.value?.showModal()
    else dialog.value?.close()
})

// Glisser le haut du panneau vers le bas le ferme
const startDrag = (event: TouchEvent) => {
    startY = event.touches[0]!.clientY
}

const drag = (event: TouchEvent) => {
    offset.value = Math.max(0, event.touches[0]!.clientY - startY)
}

const endDrag = () => {
    if (offset.value > CLOSE_DISTANCE) open.value = false

    offset.value = 0
}
</script>

<style scoped>
dialog {
    border: none;
    border-top-left-radius: var(--radius-panel);
    border-top-right-radius: var(--radius-panel);
    background-color: var(--color-background);
    color: var(--color-black);
    width: 100%;
    max-width: 100%;
    max-height: 90dvh;
    margin: auto 0 0;
    /* Ne glisse que de haut en bas */
    overflow: hidden auto;
    overscroll-behavior: contain;
    touch-action: pan-y pinch-zoom;

    translate: 0 100%;
    transition:
        translate 300ms ease-out,
        overlay 300ms allow-discrete,
        display 300ms allow-discrete;

    &[open] {
        translate: 0 0;

        @starting-style {
            translate: 0 100%;
        }
    }

    &::backdrop {
        background-color: rgb(31 26 20 / 45%);
        touch-action: none;
    }

    .content {
        display: flex;
        flex-direction: column;
        gap: 20px;
        padding: 12px 24px var(--bottom-margin);
    }

    .top {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 20px;
    }

    .handle {
        border-radius: var(--radius-round);
        background-color: var(--color-text-soft);
        opacity: 0.4;
        width: 40px;
        height: 4px;
    }

    .title {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        width: 100%;

        button {
            display: flex;
            border: none;
            border-radius: var(--radius-round);
            background-color: var(--color-card);
            padding: 12px;
            cursor: pointer;
        }
    }

    @media (min-width: 600px) {
        border-radius: var(--radius-panel);
        max-width: 440px;
        margin: auto;

        .content {
            padding: 24px;
        }

        .handle {
            display: none;
        }
    }
}
</style>
