<template>
    <BudgetsSection
        title="Revenus"
        empty-text="Ajoute ton salaire et tes aides pour commencer."
        :is-empty="!revenus.length"
        :total="`${formatAmount(total)} par mois`"
        :error="error"
        @add="openForm()"
    >
        <BudgetsRow
            v-for="revenu in revenus"
            :key="revenu.id"
            :name="revenu.name"
            :amount="formatAmount(revenu.amount)"
            @click="openForm(revenu)"
        >
            Le {{ revenu.day }} du mois
        </BudgetsRow>

        <BudgetsFormDialog
            :title="form.id ? 'Modifier le revenu' : 'Ajouter un revenu'"
            :form="form"
            @submit="save"
        >
            <UiField label="Nom">
                <input v-model="fields.name" maxlength="60" required />
            </UiField>

            <UiField label="Montant (€)">
                <input v-model="fields.amount" inputmode="decimal" required />
            </UiField>

            <UiField label="Jour du mois">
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
import type { Revenu } from '~/utils/budget.type'

const {
    data: revenus,
    error,
    refresh,
} = await useBudgetItems<Revenu>('revenus')

const form = useBudgetForm('revenus', refresh)
const fields = reactive({ name: '', amount: '', day: 1 })

const total = computed(() =>
    revenus.value.reduce((sum, { amount }) => sum + amount, 0)
)

const openForm = (revenu?: Revenu) => {
    fields.name = revenu?.name ?? ''
    fields.amount = revenu ? amountToInput(revenu.amount) : ''
    fields.day = revenu?.day ?? 1
    form.open(revenu?.id)
}

const save = () => form.save({ ...fields, amount: parseAmount(fields.amount) })
</script>
