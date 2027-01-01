<template>
    <UiFormDialog
        :title="form.id === null ? 'Ajouter une personne' : 'Modifier la fiche'"
        :form="form"
        :can-remove="!isOwn"
        @submit="save"
    >
        <UiPhotoField
            v-model="fields.photoId"
            v-model:loading="form.loading"
            round
        >
            <UiAvatar
                v-if="fields.name.trim()"
                :person="{ firstName: fields.name.trim(), photoId: null }"
                :size="96"
            />
            <Cake v-else :size="40" />
        </UiPhotoField>

        <UiField label="Nom">
            <input v-model="fields.name" maxlength="60" required />
        </UiField>

        <div class="date">
            <UiField label="Jour">
                <select v-model="fields.day" required>
                    <option v-for="day in 31" :key="day" :value="day">
                        {{ day }}
                    </option>
                </select>
            </UiField>
            <UiField label="Mois">
                <select v-model="fields.month" required>
                    <option
                        v-for="(name, index) in monthNames"
                        :key="name"
                        :value="index + 1"
                    >
                        {{ name }}
                    </option>
                </select>
            </UiField>
            <UiField label="Année">
                <input
                    v-model="fields.year"
                    inputmode="numeric"
                    maxlength="4"
                    pattern="\d{4}"
                    title="Une année en 4 chiffres, ou rien"
                />
            </UiField>
        </div>
        <p class="help">Sans l'année, l'âge n'est pas affiché.</p>

        <UiChoices
            v-model="fields.groupe"
            label="Groupe"
            :options="groupeOptions"
        />

        <UiField label="Compte dans l'app">
            <select v-model="fields.userId" :disabled="isOwn">
                <option :value="null">Aucun</option>
                <option
                    v-for="compte in comptes"
                    :key="compte.id"
                    :value="compte.id"
                >
                    {{ compte.firstName }}
                </option>
            </select>
        </UiField>
        <p class="help">
            {{
                isOwn
                    ? "C'est ta fiche : seule une autre personne peut changer ce compte."
                    : "À choisir seulement si c'est l'un de vous : les idées des autres lui seront cachées."
            }}
        </p>

        <UiField label="Notes (facultatif)">
            <textarea v-model="fields.notes" rows="3" maxlength="1000" />
        </UiField>
    </UiFormDialog>
</template>

<script setup lang="ts">
import { Cake } from '@lucide/vue'
import { groupes } from '~/utils/anniversaires'
import type { Groupe, Personne } from '~/utils/anniversaires.type'
import { getToday, monthNames } from '~/utils/month'

const props = defineProps<{
    refresh: () => Promise<unknown>
}>()

const emit = defineEmits<{
    removed: []
}>()

const groupeOptions = (Object.keys(groupes) as Groupe[]).map((value) => ({
    value,
    label: groupes[value],
}))

const me = useMe()
const { data: comptes } = useComptesLies()
const { data: personnes } = usePersonnes()

const form = useItemForm(
    '',
    async () => {
        await props.refresh()

        if (
            form.id !== null &&
            !personnes.value.some(({ id }) => id === form.id)
        ) {
            emit('removed')
        }
    },
    anniversairesURL
)

const isOwn = ref(false)
const fields = reactive({
    photoId: null as number | null,
    name: '',
    day: 1,
    month: 1,
    year: '',
    groupe: null as Groupe | null,
    userId: null as string | null,
    notes: '',
})

const open = (personne?: Personne) => {
    const today = getToday()

    isOwn.value = Boolean(personne && personne.userId === me.value?.id)
    fields.photoId = personne?.photoId ?? null
    fields.name = personne?.name ?? ''
    fields.day = personne?.day ?? Number(today.slice(8))
    fields.month = personne?.month ?? Number(today.slice(5, 7))
    fields.year = personne?.year?.toString() ?? ''
    fields.groupe = personne?.groupe ?? null
    fields.userId = personne?.userId ?? null
    fields.notes = personne?.notes ?? ''
    form.open(personne?.id)
}

const save = () =>
    form.save({ ...fields, year: fields.year ? Number(fields.year) : null })

defineExpose({ open })
</script>

<style scoped>
.date {
    display: grid;
    grid-template-columns: 1fr 1.5fr 1fr;
    gap: 12px;

    > * {
        min-width: 0;
    }

    select {
        background-position: right 8px center;
        padding-right: 28px;
        padding-left: 12px;
    }
}

.help {
    margin-top: -8px;
    color: var(--color-text-soft);
    font-size: var(--text-note);
}
</style>
