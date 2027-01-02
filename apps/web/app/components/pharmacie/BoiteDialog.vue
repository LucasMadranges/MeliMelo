<template>
    <UiFormDialog
        :title="form.id === null ? 'Ajouter une boîte' : 'Modifier la boîte'"
        :form="form"
        @submit="save"
    >
        <PharmacieScanButton v-if="form.id === null" @boite="fill" />
        <p v-if="scannedName" class="help">Boîte lue : {{ scannedName }}</p>

        <UiField :label="`Quantité (${medicamentUnits[medicament.unit]})`">
            <input
                v-model="fields.quantity"
                inputmode="numeric"
                maxlength="4"
                placeholder="Facultatif"
            />
        </UiField>
        <UiField label="Périme le (facultatif)">
            <input v-model="fields.expiresOn" type="date" />
        </UiField>
    </UiFormDialog>
</template>

<script setup lang="ts">
import { medicamentUnits, parseCount } from '~/utils/pharmacie'
import type { Boite, Medicament, ScannedBoite } from '~/utils/pharmacie.type'

const props = defineProps<{
    medicament: Medicament
    refresh: () => Promise<unknown>
}>()

const form = useItemForm(
    'boites',
    props.refresh,
    pharmacieURL,
    `${props.medicament.id}/boites`
)
const code = ref<string | null>(null)
const scannedName = ref('')
const fields = reactive({ quantity: '', expiresOn: '' })

const fill = (boite: ScannedBoite) => {
    form.errorMessage = ''

    // Sinon deux médicaments se mélangeraient sur la même fiche
    if (
        boite.medicamentId !== null &&
        boite.medicamentId !== props.medicament.id
    ) {
        form.errorMessage = `Cette boîte est « ${boite.name} », ajoute-la depuis sa fiche`
        return
    }

    code.value = boite.code
    scannedName.value = boite.name
    if (boite.expiresOn) fields.expiresOn = boite.expiresOn
    if (boite.quantity !== null && boite.unit === props.medicament.unit) {
        fields.quantity = boite.quantity.toString()
    }
}

const open = (boite?: Boite) => {
    code.value = null
    scannedName.value = ''
    fields.quantity = boite?.quantity?.toString() ?? ''
    fields.expiresOn = boite?.expiresOn ?? ''
    form.open(boite?.id)
}

const save = () => {
    const quantity = parseCount(fields.quantity)

    if (Number.isNaN(quantity)) {
        form.errorMessage = 'Écris un nombre entier, de 1 à 9999'
        return
    }

    void form.save({
        quantity,
        expiresOn: fields.expiresOn || null,
        code: code.value,
    })
}

defineExpose({ open })
</script>

<style scoped>
.help {
    color: var(--color-text-soft);
    font-size: var(--text-note);
}
</style>
