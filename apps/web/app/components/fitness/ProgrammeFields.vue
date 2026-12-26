<template>
    <UiField label="Nom">
        <input
            v-model="fields.name"
            maxlength="60"
            placeholder="Réveil sportif"
            required
        />
    </UiField>

    <UiField label="Nombre de tours">
        <input
            v-model.number="fields.rounds"
            type="number"
            inputmode="numeric"
            min="1"
            max="20"
            required
        />
    </UiField>
</template>

<script setup lang="ts">
const fields = defineModel<{ name: string; rounds: number }>({
    required: true,
})
</script>
