<template>
    <UiFormDialog
        :title="current ? `Modifier l'événement` : 'Ajouter un événement'"
        :form="form"
        @submit="save"
    >
        <UiField label="Titre">
            <input v-model="fields.title" maxlength="300" required />
        </UiField>

        <UiField label="Calendrier">
            <select v-model="fields.calendrierId" required>
                <option
                    v-for="calendrier in choices"
                    :key="calendrier.id"
                    :value="calendrier.id"
                >
                    {{ calendrier.name }}
                </option>
            </select>
        </UiField>

        <UiCheckbox v-model="isAllDay">Toute la journée</UiCheckbox>

        <div class="dates" :class="{ 'all-day': isAllDay }">
            <UiField label="Début">
                <input
                    v-model="fields.start"
                    type="date"
                    required
                    @change="updateEnd"
                />
            </UiField>
            <UiField v-if="!isAllDay" label="Heure">
                <input
                    v-model="fields.startTime"
                    type="time"
                    required
                    @change="updateEnd"
                />
            </UiField>
            <UiField label="Fin">
                <input
                    v-model="fields.end"
                    type="date"
                    :min="fields.start"
                    required
                />
            </UiField>
            <UiField v-if="!isAllDay" label="Heure">
                <input v-model="fields.endTime" type="time" required />
            </UiField>
        </div>

        <UiField label="Lieu (facultatif)">
            <input v-model="fields.place" maxlength="500" autocomplete="off" />
        </UiField>

        <UiField label="Alerte">
            <select v-model="fields.alert">
                <option :value="null">Aucune</option>
                <option
                    v-for="alert in alerts"
                    :key="alert.value"
                    :value="alert.value"
                >
                    {{ alert.label }}
                </option>
            </select>
        </UiField>

        <UiField label="Notes (facultatif)">
            <textarea v-model="fields.notes" rows="3" maxlength="10000" />
        </UiField>
    </UiFormDialog>

    <UiDialog v-model:open="hasChanged" :title="`${current?.title} a changé`">
        <p>
            Cet événement vient d'être modifié depuis un iPhone. Rien n'a été
            écrasé.
        </p>
        <UiButton @click="showChange">Voir la nouvelle version</UiButton>
        <UiButton look="secondary" @click="hasChanged = false">
            Annuler
        </UiButton>
    </UiDialog>
</template>

<script setup lang="ts">
import { addHour, fixEnd, getAlerts } from '~/utils/calendrier'
import type {
    Calendrier,
    Evenement,
    EvenementFields,
} from '~/utils/calendrier.type'

const props = defineProps<{
    calendriers: Calendrier[]
}>()

const emit = defineEmits<{
    saved: [start: string | null]
    // Modifié ailleurs : à relire
    changed: [url: string]
}>()

const api = useApi(calendrierURL)
const { errorMessage, loading, send } = useRequest()
// Propose le dernier calendrier utilisé
const lastCalendrier = useCookie<number | null>('calendrier', {
    default: () => null,
    maxAge: 365 * 24 * 60 * 60,
    sameSite: 'lax',
})

const isOpen = ref(false)
const hasChanged = ref(false)
const isAllDay = ref(false)
const current = ref<Evenement | null>(null)
const fields = reactive({
    title: '',
    calendrierId: null as number | null,
    start: '',
    startTime: '',
    end: '',
    endTime: '',
    place: '',
    alert: null as number | null,
    notes: '',
})

const choices = computed(() =>
    props.calendriers.filter(
        ({ id, isReadOnly, isShown }) =>
            !isReadOnly && (isShown || id === current.value?.calendrierId)
    )
)
const alerts = computed(() => getAlerts(isAllDay.value, fields.alert))

const open = (values: Partial<EvenementFields> & { start: string }) => {
    const startTime = values.startTime ?? '10:00'
    const [end, endTime] = addHour(values.start, startTime)

    current.value = 'url' in values ? (values as Evenement) : null
    isAllDay.value = current.value !== null && !values.startTime
    fields.title = values.title ?? ''
    fields.calendrierId =
        current.value?.calendrierId ??
        choices.value.find(({ id }) => id === lastCalendrier.value)?.id ??
        choices.value[0]?.id ??
        null
    fields.start = values.start
    fields.startTime = startTime
    fields.end = values.end ?? end
    fields.endTime = values.endTime ?? endTime
    fields.place = values.place ?? ''
    fields.alert = values.alert ?? null
    fields.notes = values.notes ?? ''
    errorMessage.value = ''
    isOpen.value = true
}

const updateEnd = () => {
    if (isAllDay.value) {
        if (fields.end < fields.start) fields.end = fields.start
        return
    }
    if (!fields.start || !fields.startTime) return

    const [end, endTime] = fixEnd(fields)
    fields.end = end
    fields.endTime = endTime
}

// Les alertes ne sont pas les mêmes pour une journée entière
const resetAlert = () => {
    if (isOpen.value) {
        fields.alert = null
        updateEnd()
    }
}
watch(isAllDay, resetAlert)

const submit = async (
    request: () => Promise<unknown>,
    start: string | null
) => {
    const isSaved = await send(request)

    if (isSaved) {
        isOpen.value = false
        emit('saved', start)
    } else if (current.value && errorMessage.value.includes('a changé')) {
        isOpen.value = false
        hasChanged.value = true
    }
}

const save = async () => {
    const { startTime, endTime, ...values } = fields
    const body = {
        ...values,
        startTime: isAllDay.value ? null : startTime,
        endTime: isAllDay.value ? null : endTime,
        url: current.value?.url,
        etag: current.value?.etag,
    }

    await submit(
        () =>
            api('evenements', { method: current.value ? 'PUT' : 'POST', body }),
        fields.start
    )
    if (!current.value) lastCalendrier.value = fields.calendrierId
}

const remove = () => {
    const { url, etag } = current.value!

    return submit(
        () => api('evenements', { method: 'DELETE', body: { url, etag } }),
        null
    )
}

const showChange = () => {
    hasChanged.value = false
    emit('changed', current.value!.url)
}

const form = reactive({
    isOpen,
    id: computed(() => (current.value ? 1 : null)),
    errorMessage,
    loading,
    remove,
})

defineExpose({ open })
</script>

<style scoped>
.dates {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
}
</style>
