<template>
    <BudgetsSection
        title="Pochettes"
        empty-text="Une pochette réserve un montant du mois pour un type de dépense."
        :is-empty="!pochettes.length"
        :total="`${formatAmount(total)} par mois`"
        :error="error"
        :can-add="types.length > 0"
        @add="openForm()"
    >
        <BudgetsNoTypes v-if="!types.length" />

        <BudgetsRow
            v-for="pochette in pochettes"
            :key="pochette.id"
            :name="pochette.name"
            :color="getType(pochette.typeId)?.color"
            @click="openForm(pochette)"
        >
            <BudgetsPochetteUsage
                v-if="getUsage(pochette.id)"
                :pochette="getUsage(pochette.id)!"
            />
        </BudgetsRow>

        <BudgetsFormDialog
            :title="form.id ? 'Modifier la pochette' : 'Ajouter une pochette'"
            :form="form"
            @submit="save"
        >
            <UiField label="Nom">
                <input v-model="fields.name" maxlength="60" required />
            </UiField>

            <UiField label="Type">
                <select v-model="fields.typeId" required>
                    <option
                        v-for="type in types"
                        :key="type.id"
                        :value="type.id"
                    >
                        {{ type.name }}
                    </option>
                </select>
            </UiField>

            <UiField label="Montant par mois (€)">
                <input v-model="fields.amount" inputmode="decimal" required />
            </UiField>
        </BudgetsFormDialog>
    </BudgetsSection>
</template>

<script setup lang="ts">
import type { BudgetType, Pochette, Suivi } from '~/utils/budget.type'

const api = useApi()
const [
    { data: pochettes, error, refresh },
    { data: types },
    { data: suivi, refresh: refreshSuivi },
] = await Promise.all([
    useBudgetItems<Pochette>('pochettes'),
    useBudgetItems<BudgetType>('types'),
    useAsyncData('pochettes-suivi', () => api<Suivi>('suivi')),
])

const form = useBudgetForm('pochettes', () =>
    Promise.all([refresh(), refreshSuivi()])
)
const fields = reactive({
    name: '',
    amount: '',
    typeId: null as number | null,
})

const total = computed(() =>
    pochettes.value.reduce((sum, { amount }) => sum + amount, 0)
)

const getType = (id: number) => types.value.find((type) => type.id === id)

const getUsage = (id: number) =>
    suivi.value?.pochettes.find((pochette) => pochette.id === id)

const openForm = (pochette?: Pochette) => {
    fields.name = pochette?.name ?? ''
    fields.amount = pochette ? amountToInput(pochette.amount) : ''
    fields.typeId = pochette?.typeId ?? null
    form.open(pochette?.id)
}

const save = () => form.save({ ...fields, amount: parseAmount(fields.amount) })
</script>
