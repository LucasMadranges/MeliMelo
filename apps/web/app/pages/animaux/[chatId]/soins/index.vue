<template>
    <AnimauxPage v-if="chat" :error="error">
        <p v-if="!soins.length && !error">
            Ajoute les vaccins, vermifuges et antipuces de {{ chat.name }} pour
            savoir quand les refaire.
        </p>

        <template v-for="group in groups" :key="group.title">
            <UiList v-if="group.soins.length" :title="group.title">
                <AnimauxRow
                    v-for="soin in group.soins"
                    :key="soin.id"
                    :icon="soinKinds[soin.kind].icon"
                    :name="soin.name"
                    :details="[describe(soin)]"
                    :info="soin.done ? null : formatCountdown(soin.date, today)"
                    :late="isLate(soin)"
                    @click="soin.done ? openForm(soin) : openDialog(soin)"
                />
            </UiList>
        </template>

        <UiButton @click="openForm()">Ajouter un soin</UiButton>

        <AnimauxSoinDialog
            v-model:open="isDialogOpen"
            :soin="selected"
            @done="refresh"
            @edit="openForm"
        />

        <UiFormDialog
            :title="form.id ? 'Modifier le soin' : 'Ajouter un soin'"
            :form="form"
            @submit="form.save(fields)"
        >
            <UiChoices
                v-model="fields.kind"
                label="Type"
                :options="kindOptions"
            />

            <UiField label="Nom">
                <input v-model="fields.name" maxlength="60" required />
            </UiField>

            <UiField :label="isDone ? 'Fait le' : 'Prochaine date'">
                <input
                    v-model="fields.date"
                    type="date"
                    :max="isDone ? today : undefined"
                    required
                />
            </UiField>

            <UiField v-if="!isDone" label="À refaire">
                <select v-model="fields.repeatMonths">
                    <option
                        v-for="{ value, label } in repeatOptions"
                        :key="label"
                        :value="value"
                    >
                        {{ label }}
                    </option>
                </select>
            </UiField>
        </UiFormDialog>
    </AnimauxPage>
</template>

<script setup lang="ts">
import { repeatOptions, soinKinds } from '~/components/animaux/soins.type'
import type { Soin, SoinKind } from '~/utils/animaux.type'

const today = getToday()
const [chat, { data: soins, error, refresh }] = await Promise.all([
    useChat(),
    useChatItems<Soin>('soins'),
])

const form = useChatItemForm('soins', refresh)
const fields = reactive({
    kind: null as SoinKind | null,
    name: '',
    date: '',
    repeatMonths: null as number | null,
})
const isDone = ref(false)
const isDialogOpen = ref(false)
const selected = ref<Soin | null>(null)

const kindOptions = (Object.keys(soinKinds) as SoinKind[]).map((kind) => ({
    value: kind,
    label: soinKinds[kind].label,
}))

const isLate = ({ done, date }: Soin) => !done && date < today

const groups = computed(() => [
    { title: 'En retard', soins: soins.value.filter(isLate) },
    {
        title: 'À venir',
        soins: soins.value.filter((soin) => !soin.done && !isLate(soin)),
    },
    {
        title: 'Faits',
        soins: soins.value.filter(({ done }) => done).reverse(),
    },
])

const describe = (soin: Soin) => {
    const date = formatDateNear(soin.date, today)
    const label = isLate(soin) ? `depuis le ${date}` : `le ${date}`
    const repeat = repeatOptions.find(
        ({ value }) => value && value === soin.repeatMonths
    )

    if (soin.done || !repeat) {
        return label.charAt(0).toUpperCase() + label.slice(1)
    }

    return `${repeat.label}, ${label}`
}

const openDialog = (soin: Soin) => {
    selected.value = soin
    isDialogOpen.value = true
}

const openForm = (soin?: Soin) => {
    fields.kind = soin?.kind ?? null
    fields.name = soin?.name ?? ''
    fields.date = soin?.date ?? ''
    fields.repeatMonths = soin?.repeatMonths ?? null
    isDone.value = soin?.done ?? false
    form.open(soin?.id)
}
</script>
