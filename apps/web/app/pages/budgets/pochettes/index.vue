<template>
    <BudgetsPage :period="suivi?.period" @change-month="changeMonth">
        <BudgetsTotal
            v-if="usages.length"
            label="Reste à dépenser"
            :amount="total"
        />

        <BudgetsNoTypes v-if="!types.length" />

        <BudgetsStatus
            :is-empty="!pochettes.length"
            empty-text="Une pochette réserve un montant du mois pour un type de dépense."
            :error="error || suiviError"
        />

        <UiCard
            v-for="pochette in usages"
            :key="pochette.id"
            class="pochette"
            clickable
            @click="openForm(pochette.id)"
        >
            <BudgetsBubble :pochette="pochette" />

            <span class="text">
                <span class="name">{{ pochette.name }}</span>
                <strong :class="{ over: pochette.remaining < 0 }">
                    {{ pochette.remaining < 0 ? 'Dépassée de' : 'Reste' }}
                    {{ formatShortAmount(Math.abs(pochette.remaining)) }}
                </strong>
                <span class="details">
                    {{ formatShortAmount(pochette.spent) }} dépensés sur
                    {{ formatShortAmount(pochette.amount) }}
                </span>
            </span>
        </UiCard>

        <UiButton v-if="types.length" @click="openForm()">
            Ajouter une pochette
        </UiButton>

        <BudgetsFormDialog
            :title="form.id ? 'Modifier la pochette' : 'Ajouter une pochette'"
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

            <UiField label="Montant par mois (€)">
                <input v-model="fields.amount" inputmode="decimal" required />
            </UiField>
        </BudgetsFormDialog>
    </BudgetsPage>
</template>

<script setup lang="ts">
import type { BudgetType, Pochette } from '~/utils/budget.type'

const { suivi: suiviRequest, changeMonth } = useSuivi()
const [
    { data: pochettes, error, refresh },
    { data: types },
    { data: suivi, error: suiviError, refresh: refreshSuivi },
] = await Promise.all([
    useBudgetItems<Pochette>('pochettes'),
    useBudgetItems<BudgetType>('types'),
    suiviRequest,
])

const usages = computed(() => suivi.value?.pochettes ?? [])

const form = useBudgetForm('pochettes', () =>
    Promise.all([refresh(), refreshSuivi()])
)
const fields = reactive({
    name: '',
    amount: '',
    typeId: null as number | null,
})

const total = computed(() =>
    usages.value.reduce((sum, { remaining }) => sum + Math.max(0, remaining), 0)
)

const typeOptions = computed(() =>
    types.value.map(({ id, name }) => ({ value: id, label: name }))
)

const openForm = (id?: number) => {
    const pochette = pochettes.value.find((item) => item.id === id)

    fields.name = pochette?.name ?? ''
    fields.amount = pochette ? amountToInput(pochette.amount) : ''
    fields.typeId = pochette?.typeId ?? null
    form.open(pochette?.id)
}

const save = () => form.save({ ...fields, amount: parseAmount(fields.amount) })
</script>

<style scoped>
.pochette {
    flex-direction: row;
    align-items: center;
    gap: 16px;

    .text {
        display: flex;
        flex-direction: column;
        min-width: 0;
    }

    .name {
        font-weight: 500;
        overflow-wrap: anywhere;
    }

    strong {
        font-family: var(--font-montserrat);
        font-size: var(--text-secondary-header);
        font-weight: 600;
    }

    .over {
        color: var(--color-error);
    }

    .details {
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }
}
</style>
