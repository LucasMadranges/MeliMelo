<template>
    <div>
        <UiField label="Quantité">
            <input
                v-model="quantity"
                inputmode="decimal"
                maxlength="10"
                placeholder="Facultatif"
            />
        </UiField>

        <UiField label="Unité">
            <select v-model="unit">
                <option v-for="(label, key) in units" :key="key" :value="key">
                    {{ label }}
                </option>
            </select>
        </UiField>
    </div>
</template>

<script setup lang="ts">
import { units } from '~/utils/recettes'
import type { IngredientUnit } from '~/utils/recettes.type'

const quantity = defineModel<string>('quantity', { required: true })
const unit = defineModel<IngredientUnit>('unit', { required: true })
</script>

<style scoped>
div {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
}
</style>
