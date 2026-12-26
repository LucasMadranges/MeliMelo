<template>
    <UiFormDialog
        :title="
            form.id === null ? 'Ajouter un ingrédient' : 'Modifier l’ingrédient'
        "
        :form="form"
        @submit="save"
    >
        <IngredientsNameField
            v-model="fields.name"
            label="Ingrédient"
            :names="names"
        />
        <IngredientsQuantityFields
            v-model:quantity="fields.quantity"
            v-model:unit="fields.unit"
        />
    </UiFormDialog>
</template>

<script setup lang="ts">
import type { ListForm } from '~/composables/useRecettes'
import { formatInput, getItemError, parseQuantity } from '~/utils/recettes'
import type { IngredientUnit, PlatIngredient } from '~/utils/recettes.type'

const props = defineProps<{
    form: ListForm<PlatIngredient>
    // Ingrédients déjà utilisés dans les plats
    names: string[]
}>()

const form = toRef(props, 'form')
const fields = reactive({
    name: '',
    quantity: '',
    unit: 'g' as IngredientUnit,
})

const open = (index: number | null, item?: PlatIngredient) => {
    fields.name = item?.name ?? ''
    fields.quantity = formatInput(item?.quantity)
    fields.unit = item?.unit ?? 'g'
    form.value.open(index)
}

const save = () => {
    const name = fields.name.trim()
    const quantity = parseQuantity(fields.quantity)
    const error = getItemError(name, quantity)

    if (error) form.value.errorMessage = error
    else form.value.save({ name, quantity, unit: fields.unit })
}

defineExpose({ open })
</script>
