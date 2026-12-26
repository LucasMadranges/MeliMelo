<template>
    <FitnessPage :error="error">
        <template #top>
            <UiPeriodPicker
                :title="formatWeek(week, today)"
                :details="formatPeriod(week, addDays(week, 6))"
                previous-label="Semaine précédente"
                next-label="Semaine suivante"
                :is-last="week === currentWeek"
                @previous="week = addDays(week, -7)"
                @next="week = addDays(week, 7)"
            />

            <div class="duration">
                <span>Temps d'activité</span>
                <strong>{{ formatDuration(summary.duration) }}</strong>
            </div>
        </template>

        <div v-if="!activites.length && !error" class="empty">
            <FitnessFigure class="figure" drawing="jumping-jacks" animated />
            <h2>Prêt à bouger ?</h2>
            <p>
                Lance une course ou crée ton premier programme. Tes activités
                apparaîtront ici.
            </p>
            <UiButton @click="isLaunching = true">Lancer une activité</UiButton>
            <UiButton look="secondary" href="/fitness/programmes">
                Créer un programme
            </UiButton>
        </div>

        <template v-else-if="!error">
            <FitnessStats :stats="stats" />

            <section>
                <h2>Minutes par jour</h2>
                <UiCard>
                    <FitnessDaysChart :days="summary.days" />
                </UiCard>
            </section>

            <section>
                <h2>Dernières activités</h2>
                <UiList>
                    <FitnessActiviteRow
                        v-for="activite in activites.slice(0, 3)"
                        :key="activite.id"
                        :activite="activite"
                        @click="dialog?.open(activite)"
                    />
                </UiList>
            </section>

            <UiButton @click="isLaunching = true">Lancer une activité</UiButton>
        </template>

        <FitnessLaunchDialog
            v-model:open="isLaunching"
            :programmes="programmes"
            :settings="settings"
        />
        <FitnessActiviteDialog
            ref="dialog"
            :form="form"
            :weight="settings.weight"
        />
    </FitnessPage>
</template>

<script setup lang="ts">
import {
    addDays,
    formatDuration,
    formatKilometers,
    formatWeek,
    getWeek,
    getWeekSummary,
} from '~/utils/fitness'
import type { Activite, Programme } from '~/utils/fitness.type'
import { formatPeriod, getToday } from '~/utils/month'

const [
    { data: activites, error, refresh },
    { data: programmes },
    { data: settings },
] = await Promise.all([
    useFitnessItems<Activite>('activites'),
    useFitnessItems<Programme>('programmes'),
    useFitnessSettings(),
])

const today = getToday()
const currentWeek = getWeek(today).start
const week = ref(currentWeek)
const isLaunching = ref(false)

const dialog = useTemplateRef('dialog')
const form = useItemForm('activites', refresh, fitnessURL)

const summary = computed(() => getWeekSummary(activites.value, week.value))
const stats = computed(() => [
    {
        value: summary.value.count,
        label: summary.value.count > 1 ? 'activités' : 'activité',
    },
    { value: summary.value.calories, label: 'kcal environ' },
    { value: formatKilometers(summary.value.distance), label: 'km' },
])
</script>

<style scoped>
.duration {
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
    }
}

.empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20px;
    text-align: center;

    .figure {
        max-width: 240px;
    }
}

section {
    display: flex;
    flex-direction: column;
    gap: 12px;
}
</style>
