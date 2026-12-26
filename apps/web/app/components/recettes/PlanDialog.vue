<template>
    <UiDialog v-model:open="open" title="Ajouter au planning">
        <form @submit.prevent="save">
            <UiField label="Jour">
                <select v-model="date">
                    <option v-for="day in days" :key="day" :value="day">
                        {{ formatLongDay(day) }}
                    </option>
                </select>
            </UiField>

            <UiChoices
                v-model="moment"
                label="Repas"
                :options="momentOptions"
                fill
            />

            <RecettesServings v-model="servings" />

            <p v-if="replaced" role="status">
                {{ replaced.name }} est déjà prévu et sera remplacé.
            </p>
            <span v-if="errorMessage" class="error" role="alert">
                {{ errorMessage }}
            </span>

            <UiButton type="submit" :disabled="loading || status === 'pending'">
                {{ replaced ? 'Remplacer' : 'Ajouter' }}
            </UiButton>
        </form>
    </UiDialog>
</template>

<script setup lang="ts">
import { addDays } from '~/utils/fitness'
import { formatDate, getToday } from '~/utils/month'
import { moments } from '~/utils/recettes'
import type { Moment, Plat } from '~/utils/recettes.type'

const props = defineProps<{
    plat: Plat
    plats: Plat[]
    // Nombre de personnes choisi sur la fiche
    initialServings: number
}>()

const momentOptions = (Object.keys(moments) as Moment[]).map((value) => ({
    value,
    label: moments[value],
}))

const open = defineModel<boolean>('open', { required: true })
const api = useApi(recettesURL)
const { errorMessage, loading, send } = useRequest()

const today = getToday()
const days = Array.from({ length: 14 }, (_, index) => addDays(today, index))
const date = ref(today)
const moment = ref<Moment>('soir')
const servings = ref(props.initialServings)

const { data: repas, status, refresh } = useRepas(date)

const replaced = computed(() => {
    const planned = repas.value.find(
        (item) => item.date === date.value && item.moment === moment.value
    )

    return planned?.platId === props.plat.id
        ? undefined
        : props.plats.find(({ id }) => id === planned?.platId)
})

watch(open, (isOpen) => {
    if (!isOpen) return

    errorMessage.value = ''
    servings.value = props.initialServings
    void refresh()
})

const formatLongDay = (day: string) => {
    const label = formatDate(day)

    return label.charAt(0).toUpperCase() + label.slice(1)
}

const save = async () => {
    const isSaved = await send(() =>
        api('repas', {
            method: 'PUT',
            body: {
                date: date.value,
                moment: moment.value,
                platId: props.plat.id,
                servings: servings.value,
            },
        })
    )

    if (!isSaved) return

    open.value = false
    await navigateTo({
        path: '/recettes/planning',
        query: { semaine: date.value },
    })
}
</script>

<style scoped>
form {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
