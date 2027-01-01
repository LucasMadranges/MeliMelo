<template>
    <!-- mousedown.prevent : garde le clavier ouvert -->
    <div
        class="toolbar"
        role="toolbar"
        aria-label="Mise en forme"
        :style="{ bottom: `${offset}px` }"
        @mousedown.prevent
    >
        <div v-if="editor.isActive('table')" class="table">
            <button
                v-for="{ label, run } in tableActions"
                :key="label"
                type="button"
                @click="run"
            >
                {{ label }}
            </button>
        </div>

        <div class="tools">
            <button
                v-for="{ label, icon, active, run } in tools"
                :key="label"
                type="button"
                :aria-label="label"
                :aria-pressed="active"
                @click="run"
            >
                <component :is="icon" :size="20" />
            </button>
        </div>
    </div>
</template>

<script setup lang="ts">
import {
    ALargeSmall,
    Bold,
    ChevronDown,
    Highlighter,
    List,
    ListChecks,
    Plus,
    Undo2,
} from '@lucide/vue'
import type { Editor } from '@tiptap/vue-3'
import { highlightColors } from '~/utils/editor'

const props = defineProps<{
    editor: Editor
}>()

const emit = defineEmits<{
    add: []
    format: []
}>()

const offset = useKeyboardOffset()
const chain = () => props.editor.chain().focus()
const color = highlightColors[1]!.value!

const tools = computed(() => [
    { label: 'Ajouter un bloc', icon: Plus, run: () => emit('add') },
    { label: 'Mise en forme', icon: ALargeSmall, run: () => emit('format') },
    {
        label: 'Gras',
        icon: Bold,
        active: props.editor.isActive('bold'),
        run: () => chain().toggleBold().run(),
    },
    {
        label: 'Surligner',
        icon: Highlighter,
        active: props.editor.isActive('highlight'),
        run: () =>
            props.editor.isActive('highlight')
                ? chain().unsetHighlight().run()
                : chain().setHighlight({ color }).run(),
    },
    {
        label: 'Cases à cocher',
        icon: ListChecks,
        active: props.editor.isActive('taskList'),
        run: () => chain().toggleTaskList().run(),
    },
    {
        label: 'Liste à puces',
        icon: List,
        active: props.editor.isActive('bulletList'),
        run: () => chain().toggleBulletList().run(),
    },
    { label: 'Annuler', icon: Undo2, run: () => chain().undo().run() },
    {
        label: 'Fermer le clavier',
        icon: ChevronDown,
        run: () => props.editor.commands.blur(),
    },
])

// Retirer la dernière ligne ou colonne retire le tableau
const tableActions = [
    { label: '+ Ligne', run: () => chain().addRowAfter().run() },
    { label: '+ Colonne', run: () => chain().addColumnAfter().run() },
    {
        label: 'Retirer la ligne',
        run: () => chain().deleteRow().run() || chain().deleteTable().run(),
    },
    {
        label: 'Retirer la colonne',
        run: () => chain().deleteColumn().run() || chain().deleteTable().run(),
    },
    { label: 'Retirer le tableau', run: () => chain().deleteTable().run() },
]
</script>

<style scoped>
.toolbar {
    position: fixed;
    /* Devant le bouton Nuxt DevTools, affiché en développement */
    z-index: 2147483647;
    right: 0;
    left: 0;
    border-top: 1px solid var(--color-border);
    background-color: var(--color-card);
    padding: 6px max(12px, calc((100% - 640px) / 2));

    button {
        border: none;
        cursor: pointer;
    }
}

.tools {
    display: flex;
    justify-content: space-between;

    button {
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: var(--radius-round);
        background: none;
        width: 44px;
        height: 44px;

        &[aria-pressed='true'] {
            background-color: var(--color-amber-soft);
        }
    }
}

.table {
    display: flex;
    gap: 8px;
    padding: 4px 0 8px;
    overflow-x: auto;
    scrollbar-width: none;

    button {
        flex-shrink: 0;
        border-radius: var(--radius-round);
        background-color: var(--color-soft);
        padding: 0 16px;
        height: 44px;
        font-size: var(--text-note);
        font-weight: 500;
    }
}
</style>
