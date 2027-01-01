<template>
    <UiFormDialog
        :title="form.id === null ? 'Ajouter un article' : 'Modifier l’article'"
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
            label="Article"
            :names="known.map(({ name }) => name)"
        />
        <IngredientsQuantityFields
            v-model:quantity="fields.quantity"
            v-model:unit="fields.unit"
        />

        <UiField label="Rayon">
            <select v-model="fields.rayon" @change="isRayonChosen = true">
                <option v-for="(label, key) in rayons" :key="key" :value="key">
                    {{ label }}
                </option>
            </select>
        </UiField>
    </UiFormDialog>
</template>

<script setup lang="ts">
import type { ItemForm } from '~/composables/useItemForm'
import { findRayon, rayons } from '~/utils/courses'
import type { ScannedProduct } from '~/utils/frigo.type'
import type { Article, KnownIngredient, Rayon } from '~/utils/courses.type'
import { formatInput, getItemError, parseQuantity } from '~/utils/recettes'
import type { IngredientUnit } from '~/utils/recettes.type'

const props = defineProps<{
    form: ItemForm
    known: KnownIngredient[]
}>()

const form = toRef(props, 'form')
const isRayonChosen = ref(false)
const code = ref<string | null>(null)
const fields = reactive({
    name: '',
    quantity: '',
    unit: 'piece' as IngredientUnit,
    rayon: 'autre' as Rayon,
})

// Le rayon déjà choisi pour cet article revient tout seul
watch(
    () => fields.name,
    (name) => {
        if (!isRayonChosen.value) fields.rayon = findRayon(props.known, name)
    }
)

const fill = (product: ScannedProduct) => {
    code.value = product.code
    fields.name = product.name
    fields.quantity = formatInput(product.quantity)
    fields.unit = product.unit
}

const open = (article?: Article) => {
    isRayonChosen.value = Boolean(article)
    code.value = null
    fields.name = article?.name ?? ''
    fields.quantity = formatInput(article?.quantity)
    fields.unit = article?.unit ?? 'piece'
    fields.rayon = article?.rayon ?? 'autre'
    form.value.open(article?.id)
}

const save = () => {
    const name = fields.name.trim()
    const quantity = parseQuantity(fields.quantity)
    const error = getItemError(name, quantity)

    if (error) form.value.errorMessage = error
    else void form.value.save({ ...fields, name, quantity, code: code.value })
}

defineExpose({ open })
</script>
