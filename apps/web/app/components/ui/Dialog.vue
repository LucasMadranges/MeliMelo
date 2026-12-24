<template>
    <dialog
        ref="dialog"
        :aria-label="title"
        @close="open = false"
        @click.self="open = false"
    >
        <div class="content">
            <div class="title">
                <h2>{{ title }}</h2>
                <button type="button" aria-label="Fermer" @click="open = false">
                    <X />
                </button>
            </div>

            <slot />
        </div>
    </dialog>
</template>

<script setup lang="ts">
import { X } from '@lucide/vue'

defineProps<{
    title: string
}>()

const open = defineModel<boolean>('open', { required: true })
const dialog = useTemplateRef('dialog')

watch(open, (isOpen) => {
    if (isOpen) dialog.value?.showModal()
    else dialog.value?.close()
})
</script>

<style scoped>
dialog {
    border: none;
    border-top-left-radius: 32px;
    border-top-right-radius: 32px;
    width: 100%;
    max-width: 100%;
    max-height: 90dvh;
    margin: auto 0 0;

    &::backdrop {
        background-color: rgb(0 0 0 / 40%);
    }

    .content {
        display: flex;
        flex-direction: column;
        gap: 18px;
        padding: 24px 18px;
    }

    .title {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;

        button {
            display: flex;
            border: none;
            background: none;
            color: var(--color-black);
            padding: 10px;
            cursor: pointer;
        }
    }

    @media (min-width: 600px) {
        border-radius: 32px;
        max-width: 440px;
        margin: auto;
    }
}
</style>
