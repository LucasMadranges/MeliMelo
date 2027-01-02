<template>
    <UiColors v-model="selected" :colors="colors" />
</template>

<script setup lang="ts">
import { carteColors } from '~/utils/fidelite'
import type { CarteColor } from '~/utils/fidelite.type'

const colors = (Object.keys(carteColors) as CarteColor[]).map((value) => ({
    value,
    ...carteColors[value],
}))

const selected = defineModel<CarteColor>({ required: true })
</script>
