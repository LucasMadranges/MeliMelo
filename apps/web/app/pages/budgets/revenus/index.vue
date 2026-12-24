<template>
    <BudgetsPage>
        <BudgetsTotal
            v-if="revenus.length"
            label="Total par mois"
            :amount="total"
        />

        <BudgetsStatus
            :is-empty="!revenus.length"
            empty-text="Ajoute ton salaire et tes aides pour commencer."
            :error="error"
        />

        <BudgetsList v-if="revenus.length">
            <BudgetsRow
                v-for="revenu in revenus"
                :key="revenu.id"
                :name="revenu.name"
                :amount="formatAmount(revenu.amount)"
                color="var(--color-positive)"
                @click="openForm(revenu)"
            >
                Le {{ formatDay(revenu.day) }} du mois
            </BudgetsRow>
        </BudgetsList>

        <UiButton @click="openForm()">Ajouter un revenu</UiButton>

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
    </BudgetsPage>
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
