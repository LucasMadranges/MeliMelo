<template>
    <div class="editor" :class="{ writing: isWriting }">
        <EditorContent :editor="editor" />

        <p v-if="loading" class="info">Envoi de la photo…</p>
        <p v-if="errorMessage" class="info error" role="alert">
            {{ errorMessage }}
        </p>

        <NotesToolbar
            v-if="editor && isWriting"
            :editor="editor"
            @add="isAdding = true"
            @format="isFormatting = true"
        />

        <template v-if="editor">
            <NotesBlockDialog v-model:open="isAdding" @choose="addBlock" />
            <NotesFormatDialog
                v-model:open="isFormatting"
                :editor="editor"
                @link="openLink"
            />
            <NotesLinkDialog v-model:open="isLinking" :editor="editor" />
        </template>

        <input
            ref="photoInput"
            type="file"
            accept="image/*"
            hidden
            @change="addPhoto"
        />
    </div>
</template>

<script setup lang="ts">
import type { HocuspocusProvider } from '@hocuspocus/provider'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import { extensions } from '~/utils/editor'
import { getDirectExtensions } from '~/utils/editor-direct'
import type { BlockType } from './blocks.type'

const props = defineProps<{
    provider: HocuspocusProvider
    isPrivate: boolean
}>()

const emit = defineEmits<{
    subPage: []
}>()

const isWriting = ref(false)
const isAdding = ref(false)
const isFormatting = ref(false)
const isLinking = ref(false)
const photoInput = useTemplateRef('photoInput')
const { loading, errorMessage, send } = useRequest()
const api = useApi('/api')
const me = useMe()

const editor = useEditor({
    extensions: [
        ...extensions,
        ...getDirectExtensions(props.provider, me.value!, props.isPrivate),
    ],
    editorProps: {
        attributes: { 'aria-label': 'Contenu de la page' },
        // Garde la ligne écrite au-dessus de la barre d'outils
        scrollThreshold: { top: 0, right: 0, bottom: 140, left: 0 },
        scrollMargin: { top: 24, right: 0, bottom: 160, left: 0 },
    },
    onFocus: () => {
        isWriting.value = true
    },
    onBlur: () => {
        isWriting.value = false
    },
})

const openLink = () => {
    isFormatting.value = false
    isLinking.value = true
}

const addBlock = async (type: BlockType) => {
    if (type === 'photo') photoInput.value?.click()

    isAdding.value = false
    await nextTick()

    if (type === 'subPage') return emit('subPage')
    if (type === 'link') {
        isLinking.value = true
        return
    }

    const chain = editor.value!.chain().focus()

    const actions = {
        title: () => chain.toggleHeading({ level: 2 }),
        subtitle: () => chain.toggleHeading({ level: 3 }),
        list: () => chain.toggleBulletList(),
        numbers: () => chain.toggleOrderedList(),
        tasks: () => chain.toggleTaskList(),
        table: () => chain.insertTable({ rows: 3, cols: 3 }),
        box: () => chain.toggleWrap('encadre'),
        quote: () => chain.toggleBlockquote(),
        line: () => chain.setHorizontalRule(),
        photo: () => chain,
    }
    actions[type]().run()
}

const addPhoto = async (event: Event) => {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return

    await send(async () => {
        const image = await loadPhoto(file).catch(() => {
            throw { data: { message: 'Cette photo ne peut pas être lue' } }
        })

        try {
            const body = new FormData()
            body.append('photo', await shrinkPhoto(image), 'photo.jpg')
            const { id } = await api<{ id: number }>('photos', {
                method: 'POST',
                body,
            })
            editor.value
                ?.chain()
                .insertContent({ type: 'photo', attrs: { photoId: id } })
                .run()
        } finally {
            closePhoto(image)
        }
    })
}

defineExpose({
    focus: () => editor.value?.commands.focus('start'),
})
</script>

<style scoped>
.editor {
    display: flex;
    flex-direction: column;
    gap: 12px;

    &.writing {
        padding-bottom: 140px;
    }
}

.info {
    color: var(--color-text-soft);
    font-size: var(--text-note);

    &.error {
        color: var(--color-error);
    }
}

:deep(.tiptap) {
    min-height: 160px;
    caret-color: var(--color-lagoon);
    overflow-wrap: anywhere;
    outline: none;

    > * + *,
    [data-encadre] > * + *,
    blockquote > * + * {
        margin-top: 12px;
    }

    > h2,
    > h3 {
        margin-top: 24px;

        &:first-child {
            margin-top: 0;
        }
    }

    ul,
    ol {
        padding-left: 24px;
    }

    a {
        color: var(--color-lagoon);
    }

    mark {
        border-radius: 3px;
        color: inherit;
    }

    hr {
        border: none;
        border-top: 1px solid var(--color-border);
        margin: 24px 0;
    }

    blockquote {
        border-left: 3px solid var(--color-lagoon);
        padding-left: 12px;
        font-style: italic;
    }

    [data-encadre] {
        position: relative;
        border-radius: var(--radius-field);
        background-color: var(--color-amber-soft);
        padding: 14px 16px 14px 50px;

        &::before {
            position: absolute;
            left: 16px;
            content: '💡';
        }
    }

    img {
        display: block;
        border-radius: var(--radius-field);
        max-width: 100%;
        max-height: 70vh;
    }

    hr,
    img {
        &.ProseMirror-selectednode {
            outline: 2px solid var(--color-lagoon);
            outline-offset: 2px;
        }
    }

    ul[data-type='taskList'] {
        padding-left: 0;
        list-style: none;

        ul[data-type='taskList'] {
            padding-left: 8px;
        }

        li {
            display: flex;
            gap: 12px;
            padding: 4px 0;

            > label {
                display: flex;
                height: 28px;
            }

            > div {
                flex: 1;
                min-width: 0;
                padding-top: 2px;
            }

            &[data-checked='true'] > div > p {
                color: var(--color-text-soft);
                text-decoration: line-through;
            }
        }

        input {
            appearance: none;
            border: 1.75px solid var(--color-text-soft);
            border-radius: var(--radius-round);
            width: 28px;
            height: 28px;
            cursor: pointer;

            /* Icône Check de Lucide */
            &:checked {
                border-color: var(--color-lagoon);
                background: var(--color-lagoon)
                    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'/%3E%3C/svg%3E")
                    no-repeat center;
            }
        }
    }

    .tableWrapper {
        border: 1px solid var(--color-border);
        border-radius: var(--radius-field);
        background-color: var(--color-card);
        overflow-x: auto;
    }

    table {
        border-collapse: collapse;
        width: 100%;
        font-size: var(--text-note);
    }

    th,
    td {
        border: 1px solid var(--color-border);
        padding: 10px 12px;
        min-width: 96px;
        text-align: left;
        vertical-align: top;
    }

    /* Le bord extérieur est déjà celui du cadre */
    tr:first-child > * {
        border-top: none;
    }

    tr:last-child > * {
        border-bottom: none;
    }

    tr > :first-child {
        border-left: none;
    }

    tr > :last-child {
        border-right: none;
    }

    th {
        background-color: var(--color-soft);
        font-weight: 500;
    }

    .selectedCell {
        background-color: var(--color-lagoon-soft);
    }

    .caret {
        position: relative;
        margin: 0 -1px;
        border-left: 2px solid var(--color);
        pointer-events: none;
    }

    .label {
        position: absolute;
        bottom: 100%;
        left: -2px;
        z-index: 1;
        display: flex;
        align-items: center;
        gap: 4px;

        border-radius: var(--radius-round);
        background-color: var(--color);
        padding: 2px 8px 2px 2px;
        color: white;
        font-family: var(--font-family);
        font-size: 11px;
        font-style: normal;
        font-weight: 500;
        line-height: 1;
        white-space: nowrap;
        user-select: none;
    }

    .face {
        display: flex;
        align-items: center;
        justify-content: center;

        border-radius: var(--radius-round);
        background-color: var(--color-amber-soft);
        width: 18px;
        height: 18px;
        color: var(--color-black);
        object-fit: cover;
    }

    .is-editor-empty:first-child::before {
        float: left;
        height: 0;
        color: var(--color-text-soft);
        content: attr(data-placeholder);
        pointer-events: none;
    }
}
</style>
