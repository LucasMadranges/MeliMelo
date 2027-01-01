<template>
    <UiFormDialog :title="title" :form="form" @submit="form.save(fields)">
        <UiField :label="isOwn ? 'Envie' : 'Idée'">
            <input v-model="fields.text" maxlength="120" required />
        </UiField>
        <UiField label="Détail (facultatif)">
            <input
                v-model="fields.details"
                maxlength="500"
                placeholder="Lien, prix, taille..."
            />
        </UiField>
    </UiFormDialog>
</template>

<script setup lang="ts">
import type { Idee } from '~/utils/anniversaires.type'

const props = defineProps<{
    personneId: number
    isOwn: boolean
    refresh: () => Promise<unknown>
}>()

const form = useItemForm(
    'idees',
    props.refresh,
    anniversairesURL,
    `${props.personneId}/idees`
)
const fields = reactive({ text: '', details: '' })

const title = computed(() => {
    if (form.id === null) {
        return props.isOwn ? 'Ajouter une envie' : 'Ajouter une idée'
    }

    return props.isOwn ? "Modifier l'envie" : "Modifier l'idée"
})

const open = (idee?: Idee) => {
    fields.text = idee?.text ?? ''
    fields.details = idee?.details ?? ''
    form.open(idee?.id)
}

defineExpose({ open })
</script>
