<template>
    <UiDialog v-model:open="open" title="Mise en forme">
        <div class="marks">
            <button
                v-for="{ label, icon, name } in marks"
                :key="name"
                type="button"
                :aria-label="label"
                :aria-pressed="editor.isActive(name)"
                @click="editor.chain().toggleMark(name).run()"
            >
                <component :is="icon" :size="22" />
            </button>
            <button
                type="button"
                aria-label="Lien"
                :aria-pressed="editor.isActive('link')"
                @click="emit('link')"
            >
                <Link :size="22" />
            </button>
        </div>

        <NotesColors
            title="Surligner"
            :colors="highlightColors"
            :selected="editor.getAttributes('highlight').color"
            @choose="highlight"
        />

        <NotesColors
            title="Couleur du texte"
            :colors="textColors"
            :selected="editor.getAttributes('textStyle').color"
            text
            @choose="paint"
        />
    </UiDialog>
</template>

<script setup lang="ts">
import { Bold, Italic, Link, Strikethrough, Underline } from '@lucide/vue'
import type { Editor } from '@tiptap/vue-3'
import { highlightColors, textColors } from '~/utils/editor'

const props = defineProps<{
    editor: Editor
}>()

const open = defineModel<boolean>('open', { required: true })

const emit = defineEmits<{
    link: []
}>()

const marks = [
    { name: 'bold', label: 'Gras', icon: Bold },
    { name: 'italic', label: 'Italique', icon: Italic },
    { name: 'underline', label: 'Souligné', icon: Underline },
    { name: 'strike', label: 'Barré', icon: Strikethrough },
]

const highlight = (color: string | null) => {
    const chain = props.editor.chain()
    if (color) chain.setHighlight({ color }).run()
    else chain.unsetHighlight().run()
}

const paint = (color: string | null) => {
    const chain = props.editor.chain()
    if (color) chain.setColor(color).run()
    else chain.unsetColor().run()
}
</script>

<style scoped>
.marks {
    display: flex;
    gap: 8px;

    button {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        border: none;
        border-radius: var(--radius-field);
        background-color: var(--color-card);
        height: 48px;
        cursor: pointer;

        &[aria-pressed='true'] {
            background-color: var(--color-black);
            color: white;
        }
    }
}
</style>
