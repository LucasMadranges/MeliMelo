<template>
    <FitnessPage :error="error">
        <UiList v-if="custom.length" title="Mes exercices">
            <FitnessExerciceRow
                v-for="exercice in custom"
                :key="exercice.id"
                :name="exercice.name"
                :details="zones[exercice.zone]"
                :drawing="exercice.drawing"
                @click="openForm(exercice)"
            />
        </UiList>

        <UiList title="Sans matériel">
            <FitnessExerciceRow
                v-for="exercice in base"
                :key="exercice.id"
                :name="exercice.name"
                :details="zones[exercice.zone]"
                :drawing="exercice.drawing"
                @click="show(exercice)"
            />
        </UiList>

        <UiList title="Dehors">
            <UiIconRow
                v-for="kind in outings"
                :key="kind"
                :icon="activiteIcons[kind]"
                :name="activiteNames[kind]"
                :details="['Minuteur, distance et calories']"
                :href="`/fitness/sortie/${kind}`"
            />
        </UiList>

        <UiButton @click="openForm()">Créer un exercice</UiButton>

        <UiDialog v-model:open="isShown" :title="shown?.name ?? 'Exercice'">
            <template v-if="isShown && shown">
                <FitnessFigure :drawing="shown.drawing" animated />
                <p>{{ zones[shown.zone] }}</p>
            </template>
        </UiDialog>

        <UiFormDialog
            :title="form.id ? 'Modifier l’exercice' : 'Créer un exercice'"
            :form="form"
            @submit="form.save(fields)"
        >
            <UiField label="Nom">
                <input v-model="fields.name" maxlength="60" required />
            </UiField>

            <UiField label="Zone travaillée">
                <select v-model="fields.zone">
                    <option
                        v-for="(label, zone) in zones"
                        :key="zone"
                        :value="zone"
                    >
                        {{ label }}
                    </option>
                </select>
            </UiField>

            <fieldset>
                <legend>Dessin le plus proche</legend>

                <div class="drawings">
                    <label
                        v-for="exercice in base"
                        :key="exercice.drawing"
                        :title="exercice.name"
                    >
                        <input
                            v-model="fields.drawing"
                            type="radio"
                            name="drawing"
                            :value="exercice.drawing"
                            :aria-label="exercice.name"
                        />
                        <FitnessFigure :drawing="exercice.drawing" />
                    </label>
                </div>
            </fieldset>
        </UiFormDialog>
    </FitnessPage>
</template>

<script setup lang="ts">
import { activiteIcons } from '~/components/fitness/icons.type'
import { activiteNames, zones } from '~/utils/fitness'
import type { Exercice, Zone } from '~/utils/fitness.type'

const outings = ['course', 'velo'] as const

const {
    data: exercices,
    error,
    refresh,
} = await useFitnessItems<Exercice>('exercices')

const base = computed(() => exercices.value.filter(({ custom }) => !custom))
const custom = computed(() => exercices.value.filter(({ custom }) => custom))

const shown = ref<Exercice>()
const isShown = ref(false)

const form = useItemForm('exercices', refresh, fitnessURL)
const fields = reactive({
    name: '',
    zone: 'jambes' as Zone,
    drawing: 'squats',
})

const show = (exercice: Exercice) => {
    shown.value = exercice
    isShown.value = true
}

const openForm = (exercice?: Exercice) => {
    fields.name = exercice?.name ?? ''
    fields.zone = exercice?.zone ?? 'jambes'
    fields.drawing = exercice?.drawing ?? 'squats'
    form.open(exercice?.id)
}
</script>

<style scoped>
fieldset {
    border: none;
    min-width: 0;

    legend {
        margin-bottom: 8px;
        font-size: var(--text-note);
        font-weight: 500;
    }

    .drawings {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
    }

    label {
        position: relative;
        border: 2px solid transparent;
        border-radius: var(--radius-card);
        cursor: pointer;

        &:has(:checked) {
            border-color: var(--color-black);
        }

        &:has(:focus-visible) {
            outline: 2px solid var(--color-lagoon);
            outline-offset: 2px;
        }
    }

    input {
        position: absolute;
        inset: 0;
        opacity: 0;
        cursor: pointer;
    }
}
</style>
