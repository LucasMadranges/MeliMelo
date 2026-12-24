<template>
    <BudgetsSection
        title="Charges fixes"
        empty-text="Ajoute ton loyer, tes abonnements, tes assurances..."
        :is-empty="!charges.length"
        :total="`${formatAmount(total)} par mois`"
        :error="error"
        :can-add="types.length > 0"
        @add="openForm()"
    >
        <BudgetsNoTypes v-if="!types.length" />

        <BudgetsRow
            v-for="charge in charges"
            :key="charge.id"
            :name="charge.name"
            :amount="formatAmount(charge.amount)"
            :color="getType(charge.typeId)?.color"
            @click="openForm(charge)"
        >
            <span>
                {{ charge.status === 'passee' ? 'Passée' : 'À venir' }} :
                {{ formatDate(charge.date) }}
            </span>
            <span>{{ charge.month ? 'Une fois par an' : 'Chaque mois' }}</span>
        </BudgetsRow>

        <BudgetsFormDialog
            :title="form.id ? 'Modifier la charge' : 'Ajouter une charge'"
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
    </BudgetsSection>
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

const getType = (id: number) => types.value.find((type) => type.id === id)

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
