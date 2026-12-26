<template>
    <UiPage :error="error ?? platsError">
        <template #top>
            <UiPeriodPicker
                :title="title"
                :details="title === period ? undefined : period"
                previous-label="Semaine précédente"
                next-label="Semaine suivante"
                @previous="openWeek(addDays(week, -7))"
                @next="openWeek(addDays(week, 7))"
            />
        </template>

        <template v-if="!error && !platsError">
            <UiList
                v-for="date in getPlanningDays(week, today)"
                :key="date"
                :title="formatWeekDay(date, today)"
            >
                <template v-for="{ value, label, icon } in slots" :key="value">
                    <RecettesPlatRow
                        v-if="getPlanned(date, value)"
                        :photo-id="getPlanned(date, value)!.plat.photoId"
                        :name="getPlanned(date, value)!.plat.name"
                        :details="
                            plural(
                                getPlanned(date, value)!.repas.servings,
                                'personne'
                            )
                        "
                        @click="openRepas(date, value)"
                    >
                        <span class="moment">
                            <component :is="icon" :size="16" />
                            {{ label }}
                        </span>
                    </RecettesPlatRow>

                    <button
                        v-else
                        type="button"
                        class="add"
                        :disabled="status === 'pending'"
                        @click="openChoice(date, value)"
                    >
                        <span class="plus"><Plus :size="20" /></span>
                        <span class="label">Choisir un plat</span>
                        <span class="moment">
                            <component :is="icon" :size="16" />
                            {{ label }}
                        </span>
                    </button>
                </template>
            </UiList>
        </template>

        <RecettesChooseDialog
            v-model:open="isChoosing"
            :title="`${formatWeekDay(slot.date)}, ${slot.moment}`"
            :plats="plats"
            :loading="loading"
            :error-message="errorMessage"
            @choose="choose"
        />

        <UiDialog v-model:open="isOpen" :title="selected?.plat.name ?? ''">
            <template v-if="selected">
                <p class="date">
                    {{ formatDate(slot.date) }}, {{ slot.moment }}
                </p>

                <RecettesServings
                    :model-value="selected.repas.servings"
                    :disabled="loading"
                    @update:model-value="save(selected.plat.id, $event)"
                />

                <span v-if="errorMessage" class="error" role="alert">
                    {{ errorMessage }}
                </span>

                <UiButton
                    :href="`/recettes/plats/${selected.plat.id}?personnes=${selected.repas.servings}`"
                >
                    Voir la recette
                </UiButton>
                <UiButton look="secondary" @click="change">
                    Changer de plat
                </UiButton>
                <UiButton
                    look="danger-text"
                    :disabled="loading"
                    @click="remove"
                >
                    Retirer du planning
                </UiButton>
            </template>
        </UiDialog>
    </UiPage>
</template>

<script setup lang="ts">
import { Moon, Plus, Sun } from '@lucide/vue'
import { addDays, formatWeek, getWeek, plural } from '~/utils/fitness'
import { formatDate, formatPeriod, getToday } from '~/utils/month'
import { formatWeekDay, getPlanningDays, moments } from '~/utils/recettes'
import type { Moment, Plat } from '~/utils/recettes.type'

const slots = [
    { value: 'midi' as const, label: moments.midi, icon: Sun },
    { value: 'soir' as const, label: moments.soir, icon: Moon },
]

const api = useApi(recettesURL)
const route = useRoute()
const today = getToday()

// Dans l'adresse, pour retrouver la même semaine en revenant d'une recette
const week = computed(() => {
    const asked = String(route.query.semaine)
    const isDate =
        /^\d{4}-\d{2}-\d{2}$/.test(asked) && !Number.isNaN(Date.parse(asked))

    return getWeek(isDate ? asked : today).start
})
const title = computed(() => formatWeek(week.value, today))
const period = computed(() => formatPeriod(week.value, addDays(week.value, 6)))

const openWeek = (start: string) =>
    navigateTo({ query: { semaine: start } }, { replace: true })

const [
    { data: plats, error: platsError },
    { data: repas, error, status, refresh },
] = await Promise.all([usePlats(), useRepas(week)])

const { errorMessage, loading, send } = useRequest()
const isChoosing = ref(false)
const isOpen = ref(false)
const slot = ref<{ date: string; moment: Moment }>({
    date: today,
    moment: 'midi',
})

const getPlanned = (date: string, moment: Moment) => {
    const item = repas.value.find(
        (planned) => planned.date === date && planned.moment === moment
    )
    const plat = plats.value.find(({ id }) => id === item?.platId)

    return item && plat ? { repas: item, plat } : undefined
}

const selected = computed(() => getPlanned(slot.value.date, slot.value.moment))

const openChoice = (date: string, moment: Moment) => {
    slot.value = { date, moment }
    errorMessage.value = ''
    isChoosing.value = true
}

const openRepas = (date: string, moment: Moment) => {
    slot.value = { date, moment }
    errorMessage.value = ''
    isOpen.value = true
}

const change = () => {
    isOpen.value = false
    openChoice(slot.value.date, slot.value.moment)
}

const save = (platId: number, servings: number) =>
    send(async () => {
        await api('repas', {
            method: 'PUT',
            body: { ...slot.value, platId, servings },
        })
        await refresh()
    })

// En changeant de plat, le nombre de personnes prévu reste le même
const choose = async (plat: Plat) => {
    const servings = selected.value?.repas.servings ?? plat.servings

    if (await save(plat.id, servings)) isChoosing.value = false
}

const remove = async () => {
    const { id } = selected.value!.repas
    const isRemoved = await send(async () => {
        await api(`repas/${id}`, { method: 'DELETE' })
        await refresh()
    })

    if (isRemoved) isOpen.value = false
}
</script>

<style scoped>
.add {
    display: flex;
    align-items: center;
    gap: 12px;

    border: none;
    background: none;
    padding: 12px 0;
    width: 100%;
    color: var(--color-text-soft);
    text-align: left;
    cursor: pointer;

    .plus {
        display: flex;
        border-radius: var(--radius-round);
        background-color: var(--color-soft);
        padding: 12px;
        color: var(--color-black);
    }

    .label {
        flex: 1;
    }
}

.moment {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--color-text-soft);
    font-size: var(--text-note);
}

.date {
    color: var(--color-text-soft);

    &::first-letter {
        text-transform: uppercase;
    }
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
