<template>
    <UiFormDialog
        :title="
            form.id === null ? 'Ajouter un médicament' : 'Modifier la fiche'
        "
        :form="form"
        @submit="save"
    >
        <PharmacieScanButton v-if="form.id === null" @boite="fill" />

        <UiField label="Nom">
            <input
                v-model="fields.name"
                maxlength="60"
                autocomplete="off"
                required
            />
        </UiField>

        <div class="quantity" :class="{ alone: form.id !== null }">
            <UiField v-if="form.id === null" label="Quantité">
                <input
                    v-model="fields.quantity"
                    inputmode="numeric"
                    maxlength="4"
                    placeholder="Facultatif"
                />
            </UiField>
            <UiField label="Unité">
                <select v-model="fields.unit">
                    <option
                        v-for="(label, unit) in medicamentUnits"
                        :key="unit"
                        :value="unit"
                    >
                        {{ label }}
                    </option>
                </select>
            </UiField>
        </div>

        <UiField v-if="form.id === null" label="Périme le (facultatif)">
            <input v-model="fields.expiresOn" type="date" />
        </UiField>

        <UiField label="Ajouter aux courses quand il en reste (facultatif)">
            <input
                v-model="fields.threshold"
                inputmode="numeric"
                maxlength="4"
            />
        </UiField>

        <PharmacieUsagesField v-model="fields.usages" />

        <UiPhotoField v-model="fields.photoId" v-model:loading="form.loading">
            <Pill :size="40" />
        </UiPhotoField>

        <UiField label="Notes et posologie (facultatif)">
            <textarea
                v-model="fields.notes"
                rows="3"
                maxlength="2000"
                placeholder="Recopié de la notice ou de l'ordonnance"
            />
        </UiField>
    </UiFormDialog>
</template>

<script setup lang="ts">
import { Pill } from '@lucide/vue'
import type { ItemForm } from '~/composables/useItemForm'
import { medicamentUnits, parseCount } from '~/utils/pharmacie'
import type {
    Medicament,
    MedicamentUnit,
    ScannedBoite,
    Usage,
} from '~/utils/pharmacie.type'

const props = defineProps<{
    form: ItemForm
}>()

const form = toRef(props, 'form')
const code = ref<string | null>(null)
const fields = reactive({
    name: '',
    quantity: '',
    unit: 'comprime' as MedicamentUnit,
    expiresOn: '',
    threshold: '',
    usages: [] as Usage[],
    photoId: null as number | null,
    notes: '',
})

// Ce qui est déjà écrit reste quand la base publique ne connaît pas la boîte
const fill = (boite: ScannedBoite) => {
    code.value = boite.code
    if (boite.expiresOn) fields.expiresOn = boite.expiresOn
    if (!boite.name) return

    fields.name = boite.name
    fields.quantity = boite.quantity?.toString() ?? ''
    fields.unit = boite.unit
}

const open = (medicament?: Medicament) => {
    code.value = null
    fields.name = medicament?.name ?? ''
    fields.quantity = ''
    fields.unit = medicament?.unit ?? 'comprime'
    fields.expiresOn = ''
    fields.threshold = medicament?.threshold?.toString() ?? ''
    fields.usages = [...(medicament?.usages ?? [])]
    fields.photoId = medicament?.photoId ?? null
    fields.notes = medicament?.notes ?? ''
    form.value.open(medicament?.id)
}

const openBoite = (boite: ScannedBoite) => {
    open()
    fill(boite)
}

const save = () => {
    const { quantity, expiresOn, ...fiche } = fields
    const count = parseCount(quantity)
    const threshold = parseCount(fields.threshold)

    if (Number.isNaN(count) || Number.isNaN(threshold)) {
        form.value.errorMessage = 'Écris un nombre entier, de 1 à 9999'
        return
    }

    void form.value.save({
        ...fiche,
        threshold,
        ...(form.value.id === null && {
            quantity: count,
            expiresOn: expiresOn || null,
            code: code.value,
        }),
    })
}

defineExpose({ open, openBoite })
</script>

<style scoped>
.quantity {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;

    &.alone {
        grid-template-columns: 1fr;
    }

    > * {
        min-width: 0;
    }
}
</style>
