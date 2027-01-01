<template>
    <UiFormDialog
        :title="form.id === null ? 'Ajouter un produit' : 'Modifier le produit'"
        :form="form"
        @submit="save"
    >
        <FrigoScanButton
            v-if="form.id === null"
            :known="known"
            @product="fill"
        />

        <IngredientsNameField
            v-model="fields.name"
            label="Produit"
            :names="known.map(({ name }) => name)"
        />
        <IngredientsQuantityFields
            v-model:quantity="fields.quantity"
            v-model:unit="fields.unit"
        />

        <UiChoices
            v-model="fields.place"
            label="Endroit"
            :options="options"
            @change="isPlaceChosen = true"
        />

        <UiField label="À manger avant le (facultatif)">
            <input v-model="fields.expiresOn" type="date" />
        </UiField>
    </UiFormDialog>
</template>

<script setup lang="ts">
import type { ItemForm } from '~/composables/useItemForm'
import type { KnownIngredient } from '~/utils/courses.type'
import { findPlace, places } from '~/utils/frigo'
import type { Place, ScannedProduct, Stock } from '~/utils/frigo.type'
import { formatInput, getItemError, parseQuantity } from '~/utils/recettes'
import type { IngredientUnit } from '~/utils/recettes.type'

const props = defineProps<{
    form: ItemForm
    known: KnownIngredient[]
}>()

const options = (Object.keys(places) as Place[]).map((value) => ({
    value,
    label: places[value],
}))

const form = toRef(props, 'form')
const isPlaceChosen = ref(false)
const code = ref<string | null>(null)
const fields = reactive({
    name: '',
    quantity: '',
    unit: 'piece' as IngredientUnit,
    place: 'frigo' as Place,
    expiresOn: '',
})

// L'endroit habituel de ce produit revient tout seul
watch(
    () => fields.name,
    (name) => {
        if (!isPlaceChosen.value && name.trim()) {
            fields.place = findPlace(props.known, name) ?? 'placards'
        }
    }
)

const fill = (product: ScannedProduct) => {
    code.value = product.code
    fields.name = product.name
    fields.quantity = formatInput(product.quantity)
    fields.unit = product.unit
}

const open = (stock?: Stock) => {
    isPlaceChosen.value = Boolean(stock)
    code.value = null
    fields.name = stock?.name ?? ''
    fields.quantity = formatInput(stock?.quantity)
    fields.unit = stock?.unit ?? 'piece'
    fields.place = stock?.place ?? 'frigo'
    fields.expiresOn = stock?.expiresOn ?? ''
    form.value.open(stock?.id)
}

const openProduct = (product: ScannedProduct) => {
    open()
    fill(product)
}

const save = () => {
    const name = fields.name.trim()
    const quantity = parseQuantity(fields.quantity)
    const error = getItemError(name, quantity)

    if (error) form.value.errorMessage = error
    else {
        void form.value.save({
            ...fields,
            name,
            quantity,
            expiresOn: fields.expiresOn || null,
            code: code.value,
        })
    }
}

defineExpose({ open, openProduct })
</script>
