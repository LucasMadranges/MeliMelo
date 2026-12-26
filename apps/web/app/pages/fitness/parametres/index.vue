<template>
    <FitnessPage :error="error">
        <form v-if="!error" @submit.prevent="save">
            <UiField label="Mon poids (kg)">
                <input
                    v-model="fields.weight"
                    inputmode="decimal"
                    placeholder="70"
                />
            </UiField>
            <p>Il sert à estimer les calories. Personne d'autre ne le voit.</p>

            <UiField label="Repos entre les exercices (secondes)">
                <input
                    v-model.number="fields.rest"
                    type="number"
                    inputmode="numeric"
                    min="5"
                    max="300"
                    required
                />
            </UiField>
            <p>Ce temps est ajouté automatiquement dans tous tes programmes.</p>

            <span v-if="errorMessage" class="error" role="alert">
                {{ errorMessage }}
            </span>
            <span v-else-if="isSaved" role="status">Enregistré</span>

            <UiButton type="submit" :disabled="loading">Enregistrer</UiButton>
        </form>
    </FitnessPage>
</template>

<script setup lang="ts">
import { parseWeight, weightToInput } from '~/utils/animaux'

const api = useApi(fitnessURL)
const { data: settings, error, refresh } = await useFitnessSettings()
const { errorMessage, loading, send } = useRequest()
const isSaved = ref(false)

const fields = reactive({
    weight:
        settings.value.weight === null
            ? ''
            : weightToInput(settings.value.weight),
    rest: settings.value.rest,
})

const save = async () => {
    isSaved.value = await send(async () => {
        await api('parametres', {
            method: 'PUT',
            body: {
                // Un poids mal écrit vaut 0, que l'API refuse
                weight: fields.weight.trim()
                    ? (parseWeight(fields.weight) ?? 0)
                    : null,
                rest: fields.rest,
            },
        })
        await refresh()
    })
}
</script>

<style scoped>
form {
    display: flex;
    flex-direction: column;
    gap: 12px;

    p {
        margin-bottom: 12px;
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }

    .error {
        color: var(--color-error);
    }
}
</style>
