<template>
    <BudgetsPage>
        <BudgetsTotal
            v-if="epargnes.length"
            label="Déjà de côté"
            :amount="total"
        />

        <BudgetsStatus
            :is-empty="!epargnes.length"
            empty-text="Mets de côté chaque mois pour des vacances, un projet..."
            :error="error"
        />

        <BudgetsEpargneCard
            v-for="epargne in epargnes"
            :key="epargne.id"
            :epargne="epargne"
            clickable
            @click="openForm(epargne)"
        >
            {{ formatShortAmount(epargne.amount) }} le
            {{ formatDay(epargne.day) }} du mois
        </BudgetsEpargneCard>

        <UiButton @click="openForm()">Ajouter une épargne</UiButton>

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
    </BudgetsPage>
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
    epargnes.value.reduce((sum, { saved }) => sum + saved, 0)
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
