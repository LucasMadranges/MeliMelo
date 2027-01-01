<template>
    <UiDialog v-model:open="open" title="Lien">
        <form @submit.prevent="save">
            <UiField label="Adresse" :invalid="isInvalid">
                <input
                    v-model="address"
                    inputmode="url"
                    autocapitalize="off"
                    autocomplete="off"
                    placeholder="exemple.fr"
                />
            </UiField>

            <p v-if="isInvalid" role="alert">
                Cette adresse n'est pas valable.
            </p>

            <UiButton type="submit">Enregistrer</UiButton>
            <UiButton v-if="isLink" look="danger-text" @click="remove">
                Retirer le lien
            </UiButton>
        </form>
    </UiDialog>
</template>

<script setup lang="ts">
import type { Editor } from '@tiptap/vue-3'
import { toHref } from '~/utils/notes'

const props = defineProps<{
    editor: Editor
}>()

const open = defineModel<boolean>('open', { required: true })
const address = ref('')
const isInvalid = ref(false)
const isLink = ref(false)

watch(open, (isOpen) => {
    if (!isOpen) return

    address.value = props.editor.getAttributes('link').href ?? ''
    isLink.value = props.editor.isActive('link')
    isInvalid.value = false
})

const save = async () => {
    const href = toHref(address.value)
    isInvalid.value = !href
    if (!href) return

    open.value = false
    await nextTick()
    const chain = props.editor.chain().focus()

    // Sans texte choisi, l'adresse sert de texte
    if (props.editor.state.selection.empty && !isLink.value) {
        chain
            .insertContent([
                {
                    type: 'text',
                    text: address.value.trim(),
                    marks: [{ type: 'link', attrs: { href } }],
                },
                { type: 'text', text: ' ' },
            ])
            .run()
    } else {
        chain.extendMarkRange('link').setLink({ href }).run()
    }
}

const remove = async () => {
    open.value = false
    await nextTick()
    props.editor.chain().focus().extendMarkRange('link').unsetLink().run()
}
</script>

<style scoped>
form {
    display: flex;
    flex-direction: column;
    gap: 16px;

    p {
        color: var(--color-error);
        font-size: var(--text-note);
    }
}
</style>
