<template>
    <UiFormDialog
        :title="
            form.id === null ? 'Ajouter un ingrédient' : 'Modifier l’ingrédient'
        "
        :form="form"
        @submit="save"
    >
        <UiField label="Ingrédient">
            <input
                v-model="fields.name"
                maxlength="60"
                autocomplete="off"
                required
            />
        </UiField>

        <UiList v-if="suggestions.length">
            <button
                v-for="name in suggestions"
                :key="name"
                type="button"
                class="suggestion"
                @click="fields.name = name"
            >
                {{ name }}
            </button>
        </UiList>

        <div class="row">
            <UiField label="Quantité">
                <input
                    v-model="fields.quantity"
                    inputmode="decimal"
                    maxlength="10"
                    placeholder="Facultatif"
                />
            </UiField>

            <UiField label="Unité">
                <select v-model="fields.unit">
                    <option
                        v-for="(label, unit) in units"
                        :key="unit"
                        :value="unit"
                    >
                        {{ label }}
                    </option>
                </select>
            </UiField>
        </div>
    </UiFormDialog>
</template>

<script setup lang="ts">
import type { ListForm } from '~/composables/useRecettes'
import { parseQuantity, suggestIngredients, units } from '~/utils/recettes'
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

const suggestions = computed(() => suggestIngredients(props.names, fields.name))

const open = (index: number | null, item?: PlatIngredient) => {
    fields.name = item?.name ?? ''
    fields.quantity = item?.quantity?.toString().replace('.', ',') ?? ''
    fields.unit = item?.unit ?? 'g'
    form.value.open(index)
}

const save = () => {
    const name = fields.name.trim()
    const quantity = parseQuantity(fields.quantity)

    if (!name || quantity === 0 || Number(quantity) > 100_000) {
        form.value.errorMessage = name
            ? "La quantité n'est pas valide"
            : 'Le nom est obligatoire'
        return
    }

    form.value.save({ name, quantity, unit: fields.unit })
}

defineExpose({ open })
</script>

<style scoped>
.suggestion {
    display: block;
    border: none;
    background: none;
    padding: 12px 0;
    width: 100%;
    min-height: 44px;
    text-align: left;
    cursor: pointer;
}

.row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
}
</style>
