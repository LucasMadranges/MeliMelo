<template>
    <UiDialog v-model:open="isOpen" :title="evenement?.title ?? ''">
        <template v-if="evenement">
            <ul>
                <li>
                    <CalendarDays :size="20" aria-hidden="true" />
                    <div>
                        {{ dates[0] }}
                        <small>{{ dates[1] }}</small>
                    </div>
                </li>
                <li v-if="evenement.isRecurring">
                    <Repeat :size="20" aria-hidden="true" />
                    Se répète
                </li>
                <li v-if="calendrier">
                    <span
                        class="dot"
                        :style="{ backgroundColor: calendrier.color }"
                    ></span>
                    {{ calendrier.name }}
                </li>
                <li v-if="evenement.place">
                    <MapPin :size="20" aria-hidden="true" />
                    <div>{{ evenement.place }}</div>
                </li>
                <li v-if="alert">
                    <Bell :size="20" aria-hidden="true" />
                    {{ alert }}
                </li>
                <li v-if="evenement.notes">
                    <FileText :size="20" aria-hidden="true" />
                    <div class="notes">{{ evenement.notes }}</div>
                </li>
            </ul>

            <p v-if="evenement.isRecurring">
                Un événement répété se modifie dans l'app Calendrier de ton
                iPhone.
            </p>
            <p v-else-if="calendrier?.isReadOnly">
                Ce calendrier est en lecture seule.
            </p>

            <div class="actions">
                <UiButton v-if="canEdit" @click="edit">Modifier</UiButton>
                <UiButton
                    v-if="evenement.place"
                    look="secondary"
                    @click="openDirections(evenement.place)"
                >
                    Itinéraire
                </UiButton>
            </div>
        </template>
    </UiDialog>
</template>

<script setup lang="ts">
import { Bell, CalendarDays, FileText, MapPin, Repeat } from '@lucide/vue'
import { describeAlert, describeDates } from '~/utils/calendrier'
import type { Calendrier, Evenement } from '~/utils/calendrier.type'

const props = defineProps<{
    calendriers: Calendrier[]
}>()

const emit = defineEmits<{
    edit: [evenement: Evenement]
}>()

const isOpen = ref(false)
const evenement = ref<Evenement | null>(null)

const calendrier = computed(() =>
    props.calendriers.find(({ id }) => id === evenement.value?.calendrierId)
)
const dates = computed(() =>
    evenement.value ? describeDates(evenement.value) : []
)
const alert = computed(() => evenement.value && describeAlert(evenement.value))
const canEdit = computed(
    () =>
        !evenement.value?.isRecurring &&
        calendrier.value &&
        !calendrier.value.isReadOnly
)

const open = (item: Evenement) => {
    evenement.value = item
    isOpen.value = true
}

const edit = () => {
    isOpen.value = false
    emit('edit', evenement.value!)
}

const openDirections = (place: string) =>
    window.open(getDirectionsUrl(place, navigator.userAgent), '_blank')

defineExpose({ open })
</script>

<style scoped>
ul {
    display: flex;
    flex-direction: column;
    gap: 16px;
    border-radius: var(--radius-card);
    background-color: var(--color-card);
    padding: 16px;
    list-style: none;
}

li {
    display: flex;
    gap: 12px;

    > div {
        min-width: 0;
        overflow-wrap: anywhere;
    }

    .lucide {
        margin-top: 2px;
        color: var(--color-text-soft);
    }
}

small {
    display: block;
    color: var(--color-text-soft);
    font-size: var(--text-note);
}

.dot {
    flex-shrink: 0;
    border-radius: var(--radius-round);
    width: 12px;
    height: 12px;
    margin: 6px 4px;
}

.notes {
    white-space: pre-line;
}

p {
    color: var(--color-text-soft);
    font-size: var(--text-note);
}

.actions {
    display: flex;
    flex-direction: column;
    gap: 12px;

    &:empty {
        display: none;
    }
}
</style>
