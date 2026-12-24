<template>
    <AnimauxPage v-if="chat" :error="error">
        <p v-if="!rendezVous.length && !error">
            Garde ici les visites de {{ chat.name }} chez le vétérinaire.
        </p>

        <UiList v-if="upcoming.length" title="À venir">
            <div v-for="item in upcoming" :key="item.id">
                <AnimauxRow
                    :icon="Stethoscope"
                    :name="item.reason"
                    :details="[
                        `Le ${formatDateNear(item.date, today)} à ${formatTime(item.time)}`,
                        item.vet,
                        item.address,
                        item.notes,
                    ]"
                    :info="formatCountdown(item.date, today)"
                    @click="openForm(item)"
                />

                <UiButton
                    v-if="item.address"
                    look="secondary"
                    class="directions"
                    @click="openDirections(item.address)"
                >
                    <Navigation :size="20" />
                    Itinéraire
                </UiButton>
            </div>
        </UiList>

        <UiList v-if="past.length" title="Passés">
            <AnimauxRow
                v-for="item in past"
                :key="item.id"
                :icon="Stethoscope"
                :name="item.reason"
                :details="[
                    `Le ${formatDateNear(item.date, today)}`,
                    item.notes,
                ]"
                @click="openForm(item)"
            />
        </UiList>

        <UiButton @click="openForm()">Ajouter un rendez-vous</UiButton>

        <UiFormDialog
            :title="
                form.id ? 'Modifier le rendez-vous' : 'Ajouter un rendez-vous'
            "
            :form="form"
            @submit="form.save(fields)"
        >
            <UiField label="Motif">
                <input v-model="fields.reason" maxlength="60" required />
            </UiField>

            <UiField label="Date">
                <input v-model="fields.date" type="date" required />
            </UiField>

            <UiField label="Heure">
                <input v-model="fields.time" type="time" required />
            </UiField>

            <UiField label="Vétérinaire (facultatif)">
                <input v-model="fields.vet" maxlength="60" />
            </UiField>

            <UiField label="Adresse (facultatif)">
                <input
                    v-model="fields.address"
                    maxlength="200"
                    autocomplete="off"
                />
            </UiField>

            <UiField label="Notes (facultatif)">
                <textarea
                    v-model="fields.notes"
                    maxlength="500"
                    rows="3"
                ></textarea>
            </UiField>
        </UiFormDialog>
    </AnimauxPage>
</template>

<script setup lang="ts">
import { Navigation, Stethoscope } from '@lucide/vue'
import type { RendezVous } from '~/utils/animaux.type'

const today = getToday()
const [chat, { data: rendezVous, error, refresh }] = await Promise.all([
    useChat(),
    useChatItems<RendezVous>('rendez-vous'),
])

const form = useChatItemForm('rendez-vous', refresh)
const fields = reactive({
    reason: '',
    date: '',
    time: '',
    vet: '',
    address: '',
    notes: '',
})

const upcoming = computed(() =>
    rendezVous.value.filter(({ date }) => date >= today)
)
const past = computed(() =>
    rendezVous.value.filter(({ date }) => date < today).reverse()
)

const openForm = (item?: RendezVous) => {
    // Un nouveau rendez-vous reprend le vétérinaire et l'adresse du dernier
    const last = item ?? rendezVous.value.at(-1)

    fields.reason = item?.reason ?? ''
    fields.date = item?.date ?? ''
    fields.time = item?.time ?? ''
    fields.vet = (last ? last.vet : chat.value?.vet) ?? ''
    fields.address = last?.address ?? ''
    fields.notes = item?.notes ?? ''
    form.open(item?.id)
}

const openDirections = (address: string) =>
    window.open(getDirectionsUrl(address, navigator.userAgent), '_blank')
</script>

<style scoped>
.directions {
    margin: 4px 0 12px;
    min-height: 44px;
    padding: 8px 24px;
}
</style>
