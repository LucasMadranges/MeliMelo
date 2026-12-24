<template>
    <BudgetsPage>
        <BudgetsTotal
            v-if="charges.length"
            label="Total par mois"
            :amount="total"
        />

        <BudgetsNoTypes v-if="!types.length" />

        <BudgetsStatus
            :is-empty="!charges.length"
            empty-text="Ajoute ton loyer, tes abonnements, tes assurances..."
            :error="error"
        />

        <BudgetsList
            v-for="group in groups"
            :key="group.label"
            :title="group.label"
        >
            <BudgetsRow
                v-for="charge in group.items"
                :key="charge.id"
                :name="charge.name"
                :amount="formatAmount(charge.amount)"
                :color="getType(charge.typeId)?.color"
                @click="openForm(charge)"
            >
                {{ getDetails(charge) }}
            </BudgetsRow>
        </BudgetsList>

        <UiButton v-if="types.length" @click="openForm()">
            Ajouter une charge fixe
        </UiButton>

        <BudgetsFormDialog
            :title="form.id ? 'Modifier la charge' : 'Ajouter une charge'"
            :form="form"
            @submit="save"
        >
            <UiField label="Nom">
                <input v-model="fields.name" maxlength="60" required />
            </UiField>

            <UiChoices
                v-model="fields.typeId"
                label="Type"
                :options="typeOptions"
            />

            <UiField label="Montant (€)">
                <input v-model="fields.amount" inputmode="decimal" required />
            </UiField>

            <UiField label="Récurrence">
                <select v-model="fields.month">
                    <option :value="null">Chaque mois</option>
                    <option
                        v-for="(name, index) in monthNames"
                        :key="name"
                        :value="index + 1"
                    >
                        Une fois par an, en {{ name }}
                    </option>
                </select>
            </UiField>

            <UiField label="Jour du prélèvement">
                <input
                    v-model="fields.day"
                    type="number"
                    min="1"
                    max="31"
                    required
                />
            </UiField>
        </BudgetsFormDialog>
    </BudgetsPage>
</template>

<script setup lang="ts">
import type { BudgetType, ChargeFixe } from '~/utils/budget.type'

const [{ data: charges, error, refresh }, { data: types }] = await Promise.all([
    useBudgetItems<ChargeFixe>('charges-fixes'),
    useBudgetItems<BudgetType>('types'),
])

const form = useBudgetForm('charges-fixes', refresh)
const fields = reactive({
    name: '',
    amount: '',
    typeId: null as number | null,
    day: 1,
    month: null as number | null,
})

const total = computed(() =>
    charges.value
        .filter((charge) => !charge.month)
        .reduce((sum, { amount }) => sum + amount, 0)
)

const typeOptions = computed(() =>
    types.value.map(({ id, name }) => ({ value: id, label: name }))
)

const groups = computed(() =>
    [
        { label: 'À venir', status: 'a-venir' },
        { label: 'Passées', status: 'passee' },
    ]
        .map(({ label, status }) => ({
            label,
            items: charges.value.filter((charge) => charge.status === status),
        }))
        .filter(({ items }) => items.length)
)

const getType = (id: number) => types.value.find((type) => type.id === id)

const getDetails = ({ day, month, date, typeId }: ChargeFixe) => {
    const type = getType(typeId)?.name

    return month
        ? `Le ${formatShortDate(date)}, ${type}, une fois par an`
        : `Le ${formatDay(day)}, ${type}`
}

const openForm = (charge?: ChargeFixe) => {
    fields.name = charge?.name ?? ''
    fields.amount = charge ? amountToInput(charge.amount) : ''
    fields.typeId = charge?.typeId ?? null
    fields.day = charge?.day ?? 1
    fields.month = charge?.month ?? null
    form.open(charge?.id)
}

const save = () => form.save({ ...fields, amount: parseAmount(fields.amount) })
</script>
