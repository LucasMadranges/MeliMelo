<template>
    <BudgetsPage :period="suivi?.period" @change-month="changeMonth">
        <template v-if="suivi" #top>
            <div class="planned">
                <span>Restant prévu ce mois-ci</span>
                <strong :class="{ negative: suivi.restantPrevu < 0 }">
                    {{ formatAmount(suivi.restantPrevu) }}
                </strong>
            </div>
        </template>

        <p v-if="error" class="negative" role="alert">
            Chargement impossible, réessaie plus tard
        </p>

        <div v-else-if="isEmpty" class="empty">
            <img src="/logos/logo.svg" alt="" width="136" height="91" />
            <h2>Ton budget est encore vide</h2>
            <p>
                Commence par ton revenu : le reste du mois se calcule à partir
                de lui.
            </p>
            <UiButton href="/budgets/revenus">Ajouter un revenu</UiButton>
        </div>

        <template v-else-if="suivi">
            <UiCard>
                <div class="date-line">
                    <span>Restant à la date du</span>
                    <label>
                        {{ formatShortDate(suivi.date) }}
                        <ChevronDown :size="16" />
                        <input
                            type="date"
                            aria-label="Choisir la date"
                            :value="suivi.date"
                            :min="suivi.period.start"
                            :max="suivi.period.end"
                            @click="openPicker"
                            @change="changeDate"
                        />
                    </label>
                </div>
                <strong
                    class="amount"
                    :class="{ negative: suivi.restantDate < 0 }"
                >
                    {{ formatAmount(suivi.restantDate) }}
                </strong>
            </UiCard>

            <section>
                <h2>Pochettes</h2>
                <UiCard>
                    <p v-if="!suivi.pochettes.length">Aucune pochette.</p>
                    <ul v-else>
                        <li
                            v-for="pochette in suivi.pochettes"
                            :key="pochette.id"
                        >
                            <BudgetsBubble :pochette="pochette" />
                            <span class="name">{{ pochette.name }}</span>
                            <strong
                                :class="{ negative: pochette.remaining < 0 }"
                            >
                                {{ formatShortAmount(pochette.remaining) }}
                            </strong>
                            <span class="details">
                                {{
                                    pochette.remaining < 0
                                        ? 'dépassée'
                                        : `reste sur ${formatShortAmount(pochette.amount)}`
                                }}
                            </span>
                        </li>
                    </ul>
                </UiCard>
            </section>

            <section>
                <h2>Dépenses par type</h2>
                <UiCard>
                    <UiTypesChart
                        v-if="suivi.types.length"
                        :types="suivi.types"
                    />
                    <p v-else>Aucune dépense ce mois-ci.</p>
                </UiCard>
            </section>

            <section>
                <h2>Épargne</h2>
                <UiCard v-if="!suivi.epargnes.length">
                    <p>Aucune épargne.</p>
                </UiCard>
                <BudgetsEpargneCard
                    v-for="epargne in suivi.epargnes"
                    :key="epargne.id"
                    :epargne="epargne"
                />
            </section>
        </template>
    </BudgetsPage>
</template>

<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'
import type { Revenu } from '~/utils/budget.type'

const { suivi: suiviRequest, date, changeMonth } = useSuivi()
const [{ data: suivi, error }, { data: revenus }] = await Promise.all([
    suiviRequest,
    useBudgetItems<Revenu>('revenus'),
])

const isEmpty = computed(
    () =>
        !revenus.value.length &&
        !suivi.value?.pochettes.length &&
        !suivi.value?.types.length &&
        !suivi.value?.epargnes.length &&
        !suivi.value?.restantDate
)

const openPicker = (event: Event) => {
    ;(event.target as HTMLInputElement).showPicker?.()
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
.planned {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;

    span {
        font-weight: 500;
    }

    strong {
        font-family: var(--font-montserrat);
        font-size: min(var(--text-amount), 11vw);
        font-weight: 600;
        letter-spacing: -0.03em;
        line-height: 1.2;
        white-space: nowrap;
    }
}

.empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20px;
    text-align: center;
}

.date-line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;

    label {
        display: flex;
        align-items: center;
        gap: 8px;

        position: relative;
        border-radius: var(--radius-round);
        background-color: var(--color-soft);
        padding: 0 12px;
        min-height: 44px;
        font-size: var(--text-note);
        font-weight: 500;
        white-space: nowrap;

        &:focus-within {
            outline: 2px solid var(--color-lagoon);
        }
    }

    input {
        position: absolute;
        inset: 0;
        opacity: 0;
        width: 100%;
        height: 100%;
        cursor: pointer;
    }
}

.amount {
    font-family: var(--font-montserrat);
    font-size: var(--text-primary-header);
    letter-spacing: -0.02em;
    line-height: 1.2;
}

section {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

ul {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 20px 8px;
    list-style: none;

    li {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        text-align: center;
    }

    .name {
        font-size: var(--text-note);
        font-weight: 500;
        overflow-wrap: anywhere;
    }

    strong {
        font-family: var(--font-montserrat);
        font-weight: 600;
    }

    .details {
        color: var(--color-text-soft);
        font-size: var(--text-caption);
    }
}

.negative {
    color: var(--color-error);
}
</style>
