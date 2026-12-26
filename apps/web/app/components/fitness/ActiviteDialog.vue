<template>
    <UiFormDialog
        :title="title"
        :form="form"
        :add-label="outing ? 'Enregistrer' : 'Ajouter'"
        @submit="save"
    >
        <UiField v-if="!outing" label="Activité">
            <select v-model="fields.kind">
                <option
                    v-for="(name, kind) in activiteNames"
                    :key="kind"
                    :value="kind"
                >
                    {{ name }}
                </option>
            </select>
        </UiField>

        <UiField v-if="!outing" label="Date">
            <input
                v-model="fields.date"
                type="date"
                :max="getToday()"
                required
            />
        </UiField>

        <UiField label="Durée (minutes)">
            <input
                v-model.number="fields.minutes"
                type="number"
                inputmode="numeric"
                min="1"
                max="1440"
                required
            />
        </UiField>

        <UiField
            v-if="fields.kind !== 'renfo'"
            label="Distance (km), facultatif"
        >
            <input
                v-model="fields.distance"
                inputmode="decimal"
                placeholder="5,2"
            />
        </UiField>

        <UiField label="Calories, estimation modifiable">
            <input
                v-model="fields.calories"
                type="number"
                inputmode="numeric"
                min="0"
                max="20000"
                @input="isEdited = true"
            />
        </UiField>

        <p v-if="weight === null">
            Ajoute ton poids dans les paramètres de Fitness pour estimer les
            calories.
        </p>

        <template v-if="outing" #actions>
            <UiButton look="danger-text" @click="emit('discard')">
                Ne pas garder
            </UiButton>
        </template>
    </UiFormDialog>
</template>

<script setup lang="ts">
import type { ItemForm } from '~/composables/useItemForm'
import {
    activiteNames,
    estimateCalories,
    formatKilometers,
    parseDistance,
} from '~/utils/fitness'
import type { Activite, ActiviteKind } from '~/utils/fitness.type'
import { getToday } from '~/utils/month'

const props = defineProps<{
    form: ItemForm
    weight: number | null
    // Course ou vélo qui vient d'être chronométré
    outing?: boolean
}>()

const emit = defineEmits<{
    discard: []
}>()

const fields = reactive({
    kind: 'course' as ActiviteKind,
    date: '',
    minutes: 30 as number | '',
    distance: '',
    calories: '' as number | '',
})
// Des calories écrites à la main ne sont plus recalculées
const isEdited = ref(false)
let source: Partial<Activite> = {}

const title = computed(() => {
    if (props.outing) {
        return fields.kind === 'velo' ? 'Vélo terminé' : 'Course terminée'
    }

    return props.form.id ? "Modifier l'activité" : 'Ajouter une activité'
})

// Garde les secondes si les minutes affichées n'ont pas changé
const duration = computed(() => {
    const minutes = Number(fields.minutes)

    return source.duration && minutes === toMinutes(source.duration)
        ? source.duration
        : minutes * 60
})
const distance = computed(() =>
    fields.kind === 'renfo' ? null : parseDistance(fields.distance)
)

const toMinutes = (seconds: number) => Math.max(1, Math.round(seconds / 60))

const estimate = () => {
    if (isEdited.value) return

    fields.calories =
        estimateCalories(
            fields.kind,
            duration.value,
            distance.value,
            props.weight
        ) ?? ''
}

watch(() => [fields.kind, fields.minutes, fields.distance], estimate)

const open = (activite: Partial<Activite> = {}) => {
    source = activite
    isEdited.value = typeof activite.calories === 'number'
    fields.kind = activite.kind ?? 'course'
    fields.date = activite.date ?? getToday()
    fields.minutes = activite.duration ? toMinutes(activite.duration) : 30
    fields.distance = activite.distance
        ? formatKilometers(activite.distance)
        : ''
    fields.calories = activite.calories ?? ''
    estimate()
    props.form.open(activite.id)
}

const save = () =>
    props.form.save({
        kind: fields.kind,
        name:
            source.kind === fields.kind && source.name
                ? source.name
                : activiteNames[fields.kind],
        date: fields.date,
        duration: duration.value,
        distance: distance.value,
        calories: fields.calories === '' ? null : fields.calories,
    })

defineExpose({ open })
</script>

<style scoped>
p {
    color: var(--color-text-soft);
    font-size: var(--text-note);
}
</style>
