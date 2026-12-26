<template>
    <UiPage>
        <template v-if="programme">
            <UiCard>
                <strong class="duration">
                    {{ formatDuration(summary.duration) }}
                </strong>
                <span class="details">
                    {{
                        summary.calories === null
                            ? 'Repos compris'
                            : `Environ ${summary.calories}\u00a0kcal, repos compris`
                    }}
                </span>
            </UiCard>

            <section>
                <h2>Exercices</h2>

                <p v-if="!items.length">
                    Ajoute les exercices dans l'ordre où tu veux les faire.
                </p>

                <UiSortableList
                    v-else
                    v-slot="{ item, index }"
                    :items="items"
                    :get-label="({ name }) => name"
                    @move="move"
                >
                    <FitnessExerciceRow
                        :name="item.name"
                        :details="describeQuantity(item)"
                        :drawing="item.drawing"
                        @click="openItem(index)"
                    />
                </UiSortableList>

                <span v-if="moveError" class="error" role="alert">
                    {{ moveError }}
                </span>

                <UiButton look="secondary" @click="openItem()">
                    Ajouter un exercice
                </UiButton>
            </section>

            <UiList>
                <button type="button" class="setting" @click="openForm">
                    <span>Nombre de tours</span>
                    <strong>{{ programme.rounds }}</strong>
                </button>
                <NuxtLink class="setting" to="/fitness/parametres">
                    <span>Repos entre les exercices</span>
                    <strong>{{ settings.rest }}&nbsp;s</strong>
                </NuxtLink>
            </UiList>

            <UiButton
                v-if="items.length"
                :href="`/fitness/seance/${programme.id}`"
            >
                <Play :size="20" />
                Lancer le programme
            </UiButton>
            <UiButton look="secondary" @click="openForm">
                Modifier ou supprimer
            </UiButton>
        </template>

        <UiFormDialog
            title="Modifier le programme"
            :form="form"
            @submit="form.save({ ...fields, exercices: toBody(items) })"
        >
            <FitnessProgrammeFields v-model="fields" />
        </UiFormDialog>

        <UiFormDialog
            :title="
                itemForm.id === null
                    ? 'Ajouter un exercice'
                    : 'Modifier l’exercice'
            "
            :form="itemForm"
            @submit="itemForm.save(itemFields)"
        >
            <UiField label="Exercice">
                <select
                    v-model="itemFields.exerciceId"
                    required
                    @change="setDefaults"
                >
                    <option
                        v-for="exercice in exercices"
                        :key="exercice.id"
                        :value="exercice.id"
                    >
                        {{ exercice.name }}
                    </option>
                </select>
            </UiField>

            <UiChoices
                v-model="itemFields.unit"
                label="Compter en"
                :options="units"
                fill
            />

            <UiField
                :label="
                    itemFields.unit === 'secondes'
                        ? 'Nombre de secondes'
                        : 'Nombre de répétitions'
                "
            >
                <input
                    v-model.number="itemFields.quantity"
                    type="number"
                    inputmode="numeric"
                    min="1"
                    max="3600"
                    required
                />
            </UiField>
        </UiFormDialog>
    </UiPage>
</template>

<script setup lang="ts">
import { Play } from '@lucide/vue'
import type { ItemForm } from '~/composables/useItemForm'
import {
    describeQuantity,
    formatDuration,
    getProgrammeSummary,
} from '~/utils/fitness'
import type { Exercice, ProgrammeExercice, Unit } from '~/utils/fitness.type'

type Item = Pick<ProgrammeExercice, 'exerciceId' | 'unit' | 'quantity'>

// Exercices où on tient la position
const held = ['gainage', 'planche', 'chaise', 'superman', 'bird-dog']
const units: { value: Unit; label: string }[] = [
    { value: 'repetitions', label: 'Répétitions' },
    { value: 'secondes', label: 'Secondes' },
]

const api = useApi(fitnessURL)
const [{ programme, refresh }, { data: exercices }, { data: settings }] =
    await Promise.all([
        useProgramme(),
        useFitnessItems<Exercice>('exercices'),
        useFitnessSettings(),
    ])

const items = ref<ProgrammeExercice[]>([])
watch(
    programme,
    (value) => {
        items.value = value?.exercices ?? []
    },
    { immediate: true }
)

const summary = computed(() =>
    getProgrammeSummary(
        { ...programme.value!, exercices: items.value },
        settings.value
    )
)

const toBody = (list: Item[]): Item[] =>
    list.map(({ exerciceId, unit, quantity }) => ({
        exerciceId,
        unit,
        quantity,
    }))

// Le programme entier est envoyé, exercices compris
const saveItems = async (list: Item[]) => {
    const { id, name, rounds } = programme.value!

    await api(`programmes/${id}`, {
        method: 'PUT',
        body: { name, rounds, exercices: toBody(list) },
    })
    await refresh()
}

const { errorMessage: moveError, send: sendMove } = useRequest()

const move = async (from: number, to: number) => {
    const previous = items.value
    const list = [...previous]
    list.splice(to, 0, ...list.splice(from, 1))
    items.value = list

    if (!(await sendMove(() => saveItems(list)))) items.value = previous
}

const form = useItemForm(
    'programmes',
    async () => {
        await refresh()

        if (!programme.value) await navigateTo('/fitness/programmes')
    },
    fitnessURL
)
const fields = ref({ name: '', rounds: 1 })

const openForm = () => {
    const { id, name, rounds } = programme.value!

    fields.value = { name, rounds }
    form.open(id)
}

const itemFields = reactive<Item>({
    exerciceId: 0,
    unit: 'repetitions',
    quantity: 12,
})

// Même formulaire que useItemForm, mais id est la place dans la liste
const useProgrammeItemForm = (): ItemForm => {
    const isOpen = ref(false)
    const id = ref<number | null>(null)
    const { errorMessage, loading, send } = useRequest()

    const saveAndClose = async (list: Item[]) => {
        if (await send(() => saveItems(list))) isOpen.value = false
    }

    return reactive({
        isOpen,
        id,
        errorMessage,
        loading,
        open: (index: number | null = null) => {
            id.value = index
            errorMessage.value = ''
            isOpen.value = true
        },
        save: (item: object) =>
            saveAndClose(
                id.value === null
                    ? [...items.value, item as Item]
                    : items.value.map((current, index) =>
                          index === id.value ? (item as Item) : current
                      )
            ),
        remove: () =>
            saveAndClose(items.value.filter((_, index) => index !== id.value)),
    })
}

const itemForm = useProgrammeItemForm()

const setDefaults = () => {
    const exercice = exercices.value.find(
        ({ id }) => id === itemFields.exerciceId
    )
    const isHeld = held.includes(exercice?.drawing ?? '')

    itemFields.unit = isHeld ? 'secondes' : 'repetitions'
    itemFields.quantity = isHeld ? 30 : 12
}

const openItem = (index: number | null = null) => {
    const item = index === null ? undefined : items.value[index]

    if (item) {
        Object.assign(itemFields, toBody([item])[0])
    } else {
        itemFields.exerciceId = exercices.value[0]?.id ?? 0
        setDefaults()
    }

    itemForm.open(index)
}
</script>

<style scoped>
section {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.duration {
    font-family: var(--font-montserrat);
    font-size: var(--text-primary-header);
    line-height: 1.2;
}

.details {
    color: var(--color-text-soft);
    font-size: var(--text-note);
}

.setting {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;

    border: none;
    background: none;
    padding: 12px 0;
    width: 100%;
    min-height: 48px;
    color: var(--color-black);
    text-align: left;
    text-decoration: none;
    cursor: pointer;
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
