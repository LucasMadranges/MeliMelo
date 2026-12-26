<template>
    <main>
        <template v-if="programme && seance && step">
            <template v-if="seance.phase === 'fin'">
                <div class="center">
                    <FitnessFigure
                        class="figure"
                        drawing="jumping-jacks"
                        animated
                    />
                    <h1>Bravo !</h1>
                    <p v-if="isSaved">
                        {{ programme.name }} est terminé et enregistré dans tes
                        activités.
                    </p>
                    <p v-else-if="errorMessage" class="error" role="alert">
                        {{ errorMessage }}
                    </p>
                    <p v-else>Enregistrement…</p>
                </div>

                <FitnessStats :stats="stats" />

                <UiButton v-if="isSaved" href="/fitness/suivi">
                    Terminer
                </UiButton>
                <UiButton v-else :disabled="loading" @click="save">
                    Réessayer
                </UiButton>
            </template>

            <template v-else>
                <div class="top">
                    <span>
                        Exercice {{ step.position }} sur
                        {{ programme.exercices.length }} · Tour
                        {{ step.round }} sur {{ programme.rounds }}
                    </span>
                    <div class="segments" aria-hidden="true">
                        <span
                            v-for="position in programme.exercices.length"
                            :key="position"
                            :class="{
                                done:
                                    position < step.position ||
                                    (position === step.position && isRest),
                                current: position === step.position && !isRest,
                            }"
                        ></span>
                    </div>
                </div>

                <div v-if="isRest" class="center">
                    <h1>Repos</h1>
                    <FitnessRing :value="remaining / settings.rest">
                        {{ Math.ceil(remaining) }}
                    </FitnessRing>
                    <UiCard v-if="next">
                        <span>Ensuite</span>
                        <div class="next">
                            <FitnessFigure :drawing="next.drawing" />
                            <span>
                                <strong>{{ next.name }}</strong>
                                <br />
                                {{ describeQuantity(next) }}
                            </span>
                        </div>
                    </UiCard>
                </div>

                <div v-else class="center">
                    <FitnessFigure
                        :key="seance.index"
                        class="figure"
                        :drawing="step.drawing"
                        animated
                    />
                    <h1>{{ step.name }}</h1>
                    <strong class="quantity">
                        {{
                            step.unit === 'secondes'
                                ? formatClock(Math.ceil(remaining))
                                : `${step.quantity} fois`
                        }}
                    </strong>
                    <span v-if="step.unit === 'repetitions'">
                        {{ formatClock(getPhaseElapsed(seance, now)) }} sur cet
                        exercice
                    </span>
                </div>

                <FitnessStats :stats="stats" />

                <div class="actions">
                    <UiButton look="secondary" @click="isStopping = true">
                        Arrêter
                    </UiButton>
                    <UiButton @click="skip">
                        {{ isRest ? 'Passer le repos' : 'Suivant' }}
                    </UiButton>
                </div>
            </template>

            <FitnessStopDialog
                v-model:open="isStopping"
                :description="stopDescription"
                :can-save="canSave"
                :loading="loading"
                :error-message="errorMessage"
                @stop="stop"
            />
        </template>
    </main>
</template>

<script setup lang="ts">
import {
    describeQuantity,
    formatClock,
    formatDuration,
    getCalories,
    plural,
} from '~/utils/fitness'
import { getToday } from '~/utils/month'
import {
    getEffort,
    getElapsed,
    getPhaseElapsed,
    getSteps,
    goNext,
    startSeance,
    syncSeance,
} from '~/utils/seance'

const MIN_DURATION = 60

definePageMeta({ layout: false })

const api = useApi(fitnessURL)
const [{ programme }, { data: settings }] = await Promise.all([
    useProgramme(),
    useFitnessSettings(),
])

if (programme.value && !programme.value.exercices.length) {
    await navigateTo(`/fitness/programmes/${programme.value.id}`, {
        replace: true,
    })
}

useWakeLock()
const now = useNow()
const { errorMessage, loading, send } = useRequest()
const isStopping = ref(false)
const isSaved = ref(false)

const steps = computed(() => (programme.value ? getSteps(programme.value) : []))
// Un programme modifié entre-temps recommence du début
const { effort: seance, forget } = useStoredEffort(
    `seance-${JSON.stringify([
        programme.value?.id,
        programme.value?.rounds,
        programme.value?.exercices.map(({ exerciceId, unit, quantity }) => [
            exerciceId,
            unit,
            quantity,
        ]),
    ])}`,
    () => startSeance(Date.now())
)

const step = computed(() => steps.value[seance.value?.index ?? 0])
const next = computed(() => steps.value[(seance.value?.index ?? 0) + 1])
const isRest = computed(() => seance.value?.phase === 'repos')
const elapsed = computed(() =>
    seance.value ? getElapsed(seance.value, now.value) : 0
)
const calories = computed(() =>
    seance.value
        ? getCalories(
              getEffort(seance.value, steps.value, now.value),
              settings.value.weight
          )
        : null
)
const remaining = computed(() => {
    if (!seance.value || !step.value) return 0

    const limit = isRest.value ? settings.value.rest : step.value.quantity

    return Math.max(0, limit - getPhaseElapsed(seance.value, now.value))
})
const stats = computed(() => [
    { value: formatClock(elapsed.value), label: 'temps total' },
    { value: calories.value ?? '–', label: 'kcal environ' },
])

const canSave = computed(() => elapsed.value >= MIN_DURATION)
const stopDescription = computed(() => {
    if (!canSave.value) return "En dessous d'une minute, rien n'est enregistré."

    const done = (seance.value?.index ?? 0) + (isRest.value ? 1 : 0)
    const kept = done
        ? `${formatDuration(elapsed.value)} et ${plural(done, 'exercice')} seront gardés`
        : `${formatDuration(elapsed.value)} seront gardées`

    return `${kept} dans tes activités.`
})

const save = async () => {
    isSaved.value = await send(() =>
        api('activites', {
            method: 'POST',
            body: {
                kind: 'renfo',
                name: programme.value!.name,
                date: getToday(),
                duration: Math.max(1, Math.round(elapsed.value)),
                calories: calories.value,
            },
        })
    )

    if (isSaved.value) forget()
}

const skip = () => {
    if (seance.value) {
        seance.value = goNext(seance.value, steps.value, Date.now())
    }
}

const stop = async () => {
    if (canSave.value) {
        await save()

        if (!isSaved.value) return
    }

    forget()
    await navigateTo('/fitness/suivi')
}

watch(now, () => {
    if (!seance.value || !steps.value.length || loading.value) return

    seance.value = syncSeance(
        seance.value,
        steps.value,
        settings.value.rest,
        now.value
    )
})

// Une séance finie s'enregistre toute seule
watch(
    () => seance.value?.phase,
    (phase) => {
        if (phase !== 'fin' || loading.value || isSaved.value) return

        isStopping.value = false
        void save()
    }
)
</script>

<style scoped>
main {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: calc(24px + env(safe-area-inset-top)) var(--page-margin)
        var(--bottom-margin);
    min-height: 100dvh;
}

.top {
    display: flex;
    flex-direction: column;
    gap: 12px;
    font-size: var(--text-note);
    font-weight: 500;
    text-align: center;
}

.segments {
    display: flex;
    gap: 4px;

    span {
        flex: 1;
        border-radius: var(--radius-round);
        background-color: var(--color-border);
        height: 6px;

        &.done {
            background-color: var(--color-lagoon);
        }

        &.current {
            background-color: var(--color-amber);
        }
    }
}

.center {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    text-align: center;
    overflow-wrap: anywhere;

    .figure {
        border-radius: var(--radius-panel);
        max-width: 420px;
    }
}

.quantity {
    font-family: var(--font-montserrat);
    font-size: var(--text-amount);
    letter-spacing: -0.03em;
    line-height: 1.2;
}

.next {
    display: flex;
    align-items: center;
    gap: 12px;

    svg {
        flex-shrink: 0;
        width: 90px;
    }
}

.actions {
    display: flex;
    gap: 12px;
}

.error {
    color: var(--color-error);
}
</style>
