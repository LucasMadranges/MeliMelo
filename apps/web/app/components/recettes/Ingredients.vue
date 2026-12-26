<template>
    <UiList>
        <component
            :is="editable ? 'button' : 'div'"
            v-for="(item, index) in ingredients"
            :key="index"
            :type="editable ? 'button' : undefined"
            class="ingredient"
            @click="editable && emit('select', index)"
        >
            <span>{{ item.name }}</span>
            <strong>{{ formatQuantity(item.quantity, item.unit) }}</strong>
        </component>
    </UiList>
</template>

<script setup lang="ts">
import { formatQuantity } from '~/utils/recettes'
import type { PlatIngredient } from '~/utils/recettes.type'

defineProps<{
    ingredients: PlatIngredient[]
    editable?: boolean
}>()

const emit = defineEmits<{
    select: [index: number]
}>()
</script>

<style scoped>
.ingredient {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;

    border: none;
    background: none;
    padding: 12px 0;
    width: 100%;
    min-height: 48px;
    text-align: left;

    span {
        overflow-wrap: anywhere;
    }

    strong {
        flex-shrink: 0;
        font-weight: 500;
    }
}

button.ingredient {
    cursor: pointer;
}
</style>
