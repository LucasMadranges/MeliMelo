<template>
    <UiIconRow
        :icon="activiteIcons[activite.kind]"
        :name="activite.name"
        :details="[describeActivite(activite)]"
        :info="
            activite.calories === null ? null : `${activite.calories}\u00a0kcal`
        "
    />
</template>

<script setup lang="ts">
import type { Activite } from '~/utils/fitness.type'
import { activiteIcons } from './icons.type'

defineProps<{
    activite: Activite
}>()
</script>
