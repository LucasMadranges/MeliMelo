<template>
    <UiField :label="label">
        <input v-model="name" maxlength="60" autocomplete="off" required />
    </UiField>

    <UiList v-if="suggestions.length">
        <button
            v-for="suggestion in suggestions"
            :key="suggestion"
            type="button"
            @click="name = suggestion"
        >
            {{ suggestion }}
        </button>
    </UiList>
</template>

<script setup lang="ts">
import { suggestIngredients } from '~/utils/recettes'

const props = defineProps<{
    label: string
    // Ingrédients déjà utilisés
    names: string[]
}>()

const name = defineModel<string>({ required: true })
const suggestions = computed(() => suggestIngredients(props.names, name.value))
</script>

<style scoped>
button {
    display: block;
    border: none;
    background: none;
    padding: 12px 0;
    width: 100%;
    min-height: 44px;
    text-align: left;
    cursor: pointer;
}
</style>
