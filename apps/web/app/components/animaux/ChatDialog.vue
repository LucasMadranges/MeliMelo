<template>
    <UiFormDialog
        :title="form.id ? 'Modifier la fiche' : 'Ajouter un chat'"
        :form="form"
        @submit="save"
    >
        <UiPhotoField
            v-model="fields.photoId"
            v-model:loading="form.loading"
            round
        >
            <Cat :size="40" />
        </UiPhotoField>

        <UiField label="Nom">
            <input v-model="fields.name" maxlength="60" required />
        </UiField>

        <UiField label="Date de naissance">
            <input
                v-model="fields.birthDate"
                type="date"
                :max="getToday()"
                required
            />
        </UiField>

        <UiChoices
            v-model="fields.sex"
            label="Sexe"
            :options="sexOptions"
            fill
        />

        <UiChoices
            v-model="fields.sterilized"
            label="Stérilisation"
            :options="sterilizedOptions"
            fill
        />

        <UiField label="Race (facultatif)">
            <input v-model="fields.breed" maxlength="60" />
        </UiField>

        <UiField label="Poids idéal adulte (kg, facultatif)">
            <input v-model="fields.idealWeight" inputmode="decimal" />
        </UiField>

        <UiField label="Numéro de puce (facultatif)">
            <input v-model="fields.chip" maxlength="60" inputmode="numeric" />
        </UiField>

        <UiField label="Vétérinaire (facultatif)">
            <input v-model="fields.vet" maxlength="60" />
        </UiField>
    </UiFormDialog>
</template>

<script setup lang="ts">
import { Cat } from '@lucide/vue'
import type { Chat } from '~/utils/animaux.type'

const sexOptions = [
    { value: 'femelle' as const, label: 'Femelle' },
    { value: 'male' as const, label: 'Mâle' },
]
const sterilizedOptions = [
    { value: 'oui', label: 'Oui' },
    { value: 'non', label: 'Non' },
]

const { data: chats, refresh } = useChats()

const form = useItemForm(
    'chats',
    async () => {
        await refresh()

        // Ajouté : le plus récent est le dernier de la liste
        if (form.id === null) {
            await navigateTo(`/animaux/${chats.value.at(-1)!.id}/fiche`)
        } else if (!chats.value.some(({ id }) => id === form.id)) {
            await navigateTo('/animaux')
        }
    },
    '/api/animaux'
)

const fields = reactive({
    photoId: null as number | null,
    name: '',
    birthDate: '',
    sex: null as Chat['sex'] | null,
    sterilized: null as string | null,
    breed: '',
    idealWeight: '',
    chip: '',
    vet: '',
})

const open = (chat?: Chat) => {
    fields.photoId = chat?.photoId ?? null
    fields.name = chat?.name ?? ''
    fields.birthDate = chat?.birthDate ?? ''
    fields.sex = chat?.sex ?? null
    fields.sterilized = chat ? (chat.sterilized ? 'oui' : 'non') : null
    fields.breed = chat?.breed ?? ''
    fields.idealWeight = chat?.idealWeight
        ? weightToInput(chat.idealWeight)
        : ''
    fields.chip = chat?.chip ?? ''
    fields.vet = chat?.vet ?? ''
    form.open(chat?.id)
}

// Un poids mal écrit vaut 0, l'API le refuse au lieu de l'oublier
const save = () =>
    form.save({
        ...fields,
        sterilized: fields.sterilized === 'oui',
        idealWeight: fields.idealWeight.trim()
            ? (parseWeight(fields.idealWeight) ?? 0)
            : null,
    })

defineExpose({ open })
</script>
