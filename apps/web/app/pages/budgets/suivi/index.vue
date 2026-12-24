<template>
    <div class="budget">
        <p v-if="error" class="negative" role="alert">
            Chargement impossible, réessaie plus tard
        </p>

        <template v-if="suivi">
            <UiMonthPicker
                :model-value="month ?? suivi.period.month"
                @update:model-value="changeMonth"
            />

            <div class="montant">
                <span>Restant prévu ce mois-ci</span>
                <strong :class="{ negative: suivi.restantPrevu < 0 }">
                    {{ formatAmount(suivi.restantPrevu) }}
                </strong>
            </div>

            <div class="montant-date">
                <UiField label="Restant à la date du">
                    <input
                        type="date"
                        :value="suivi.date"
                        :min="suivi.period.start"
                        :max="suivi.period.end"
                        @change="changeDate"
                    />
                </UiField>
                <strong :class="{ negative: suivi.restantDate < 0 }">
                    {{ formatAmount(suivi.restantDate) }}
                </strong>
            </div>

            <section>
                <h2>Pochettes</h2>
                <p v-if="!suivi.pochettes.length">Aucune pochette.</p>
                <div
                    v-for="pochette in suivi.pochettes"
                    :key="pochette.id"
                    class="card"
                >
                    <span class="label">{{ pochette.name }}</span>
                    <BudgetsPochetteUsage :pochette="pochette" />
                </div>
            </section>

            <section>
                <h2>Dépenses par type</h2>
                <UiTypesChart v-if="suivi.types.length" :types="suivi.types" />
                <p v-else>Aucune dépense ce mois-ci.</p>
            </section>

            <section>
                <h2>Épargne</h2>
                <p v-if="!suivi.epargnes.length">Aucune épargne.</p>
                <div
                    v-for="epargne in suivi.epargnes"
                    :key="epargne.id"
                    class="card"
                >
                    <div class="card-title">
                        <span class="label">{{ epargne.name }}</span>
                        <span>{{ formatAmount(epargne.saved) }}</span>
                    </div>
                    <BudgetsEpargneProgress :epargne="epargne" />
                </div>
            </section>
        </template>
    </div>
</template>

<script setup lang="ts">
import type { Suivi } from '~/utils/budget.type'

const api = useApi()
const month = ref<string>()
const date = ref<string>()

const { data: suivi, error } = await useAsyncData(
    'suivi',
    () =>
        api<Suivi>('suivi', { query: { mois: month.value, date: date.value } }),
    { watch: [month, date] }
)

const changeMonth = (value: string) => {
    month.value = value
    date.value = undefined
}

const changeDate = (event: Event) => {
    const input = event.target as HTMLInputElement

    if (!input.validity.valid) {
        input.value = suivi.value?.date ?? ''
        return
    }

    date.value = input.value || undefined
}
</script>

<style scoped>
.budget {
    display: flex;
    flex-direction: column;
    gap: 24px;

    .montant {
        display: flex;
        flex-direction: column;
        gap: 4px;

        strong {
            font-size: 36px;
            font-weight: 500;
        }
    }

    .montant-date {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        justify-content: space-between;
        gap: 12px;

        strong {
            font-size: var(--text-secondary-subtitle);
            font-weight: 500;
            line-height: 46px;
        }
    }

    section {
        display: flex;
        flex-direction: column;
        gap: 12px;
    }

    .card {
        display: flex;
        flex-direction: column;
        gap: 8px;

        border: 1px solid var(--color-border);
        border-radius: 12px;
        padding: 12px;
        font-size: var(--text-note);

        .card-title {
            display: flex;
            align-items: baseline;
            justify-content: space-between;
            gap: 12px;
            font-size: var(--text-normal);
        }

        .label {
            font-size: var(--text-important);
            font-weight: 500;
            overflow-wrap: anywhere;
        }
    }

    .negative {
        color: var(--color-error);
    }
}
</style>
