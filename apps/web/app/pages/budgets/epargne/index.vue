<template>
    <BudgetsSection
        title="Épargne"
        empty-text="Mets de côté chaque mois pour des vacances, un projet..."
        :is-empty="!epargnes.length"
        :total="`${formatAmount(total)} par mois`"
        :error="error"
        @add="openForm()"
    >
        <BudgetsRow
            v-for="epargne in epargnes"
            :key="epargne.id"
            :name="epargne.name"
            :amount="formatAmount(epargne.saved)"
            @click="openForm(epargne)"
        >
            <BudgetsEpargneProgress :epargne="epargne" />
            <span>
                {{ formatAmount(epargne.amount) }} le {{ epargne.day }} du mois
            </span>
        </BudgetsRow>

        <BudgetsFormDialog
            :title="form.id ? `Modifier l'épargne` : 'Ajouter une épargne'"
            :form="form"
            @submit="save"
        >
            <UiField label="Nom">
                <input v-model="fields.name" maxlength="60" required />
            </UiField>

            <UiField label="Versement par mois (€)">
                <input v-model="fields.amount" inputmode="decimal" required />
            </UiField>

            <UiField label="Jour du versement">
                <input
                    v-model="fields.day"
                    type="number"
                    min="1"
                    max="31"
                    required
                />
            </UiField>

            <UiField label="Objectif (€, facultatif)">
                <input v-model="fields.goal" inputmode="decimal" />
            </UiField>
        </BudgetsFormDialog>
    </BudgetsSection>
</template>

<script setup lang="ts">
import type { Epargne } from '~/utils/budget.type'

const {
    data: epargnes,
    error,
    refresh,
} = await useBudgetItems<Epargne>('epargnes')

const form = useBudgetForm('epargnes', refresh)
const fields = reactive({ name: '', amount: '', day: 1, goal: '' })

const total = computed(() =>
    epargnes.value.reduce((sum, { amount }) => sum + amount, 0)
)

const openForm = (epargne?: Epargne) => {
    fields.name = epargne?.name ?? ''
    fields.amount = epargne ? amountToInput(epargne.amount) : ''
    fields.day = epargne?.day ?? 1
    fields.goal = epargne?.goal ? amountToInput(epargne.goal) : ''
    form.open(epargne?.id)
}

// Un objectif mal écrit vaut 0, l'API le refuse au lieu de l'oublier
const save = () =>
    form.save({
        ...fields,
        amount: parseAmount(fields.amount),
        goal: fields.goal.trim() ? (parseAmount(fields.goal) ?? 0) : null,
    })
</script>
