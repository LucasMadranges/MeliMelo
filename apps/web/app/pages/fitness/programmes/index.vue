<template>
    <FitnessPage :error="error">
        <p v-if="!programmes.length && !error">
            Crée un programme pour enchaîner tes exercices, avec le repos entre
            chacun.
        </p>

        <UiCard v-for="programme in programmes" :key="programme.id">
            <NuxtLink
                class="programme"
                :to="`/fitness/programmes/${programme.id}`"
            >
                <h2>{{ programme.name }}</h2>
                <span class="details">
                    {{ describeProgramme(programme, settings) }}
                </span>

                <span v-if="programme.exercices.length" class="drawings">
                    <FitnessFigure
                        v-for="(item, index) in programme.exercices.slice(0, 4)"
                        :key="index"
                        class="drawing"
                        :drawing="item.drawing"
                    />
                    <span v-if="programme.exercices.length > 4">
                        + {{ programme.exercices.length - 4 }}
                    </span>
                </span>
            </NuxtLink>

            <UiButton
                v-if="programme.exercices.length"
                :href="`/fitness/seance/${programme.id}`"
            >
                <Play :size="20" />
                Lancer
            </UiButton>
            <UiButton
                v-else
                look="secondary"
                :href="`/fitness/programmes/${programme.id}`"
            >
                Choisir les exercices
            </UiButton>
        </UiCard>

        <UiButton
            :look="programmes.length ? 'secondary' : 'primary'"
            @click="openForm"
        >
            Créer un programme
        </UiButton>

        <UiFormDialog
            title="Créer un programme"
            add-label="Choisir les exercices"
            :form="form"
            @submit="form.save({ ...fields, exercices: [] })"
        >
            <FitnessProgrammeFields v-model="fields" />
        </UiFormDialog>
    </FitnessPage>
</template>

<script setup lang="ts">
import { Play } from '@lucide/vue'
import { describeProgramme } from '~/utils/fitness'
import type { Programme } from '~/utils/fitness.type'

const [{ data: programmes, error, refresh }, { data: settings }] =
    await Promise.all([
        useFitnessItems<Programme>('programmes'),
        useFitnessSettings(),
    ])

// Le programme créé est le dernier de la liste
const openCreated = async () => {
    await refresh()
    await navigateTo(`/fitness/programmes/${programmes.value.at(-1)?.id}`)
}

const form = useItemForm('programmes', openCreated, fitnessURL)
const fields = ref({ name: '', rounds: 3 })

const openForm = () => {
    fields.value = { name: '', rounds: 3 }
    form.open()
}
</script>

<style scoped>
.programme {
    display: flex;
    flex-direction: column;
    gap: 4px;
    color: var(--color-black);
    text-decoration: none;

    h2 {
        overflow-wrap: anywhere;
    }

    .details {
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }

    .drawings {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        align-items: center;
        gap: 8px;
        margin-top: 8px;
        font-size: var(--text-note);
        font-weight: 500;
        text-align: center;
    }
}
</style>
