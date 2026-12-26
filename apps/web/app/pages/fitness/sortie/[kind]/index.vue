<template>
    <main>
        <h1>{{ activiteNames[kind] }}</h1>

        <template v-if="sortie">
            <div class="center">
                <span class="icon">
                    <component :is="activiteIcons[kind]" :size="48" />
                </span>
                <strong role="timer">{{ formatClock(elapsed) }}</strong>
                <span v-if="calories !== null">
                    Environ {{ calories }}&nbsp;kcal
                </span>
                <span v-if="sortie.pausedAt">En pause</span>
            </div>

            <p>
                Tu peux verrouiller ton téléphone, le temps continue. La
                distance se note à l'arrivée.
            </p>

            <div class="actions">
                <UiButton look="secondary" @click="togglePause">
                    {{ sortie.pausedAt ? 'Reprendre' : 'Pause' }}
                </UiButton>
                <UiButton @click="finish">Arrêter</UiButton>
            </div>
        </template>

        <FitnessStopDialog
            v-model:open="isStopping"
            description="En dessous d'une minute, rien n'est enregistré."
            @stop="leave"
        />
        <FitnessActiviteDialog
            ref="dialog"
            outing
            :form="form"
            :weight="settings.weight"
            @discard="leave"
        />
    </main>
</template>

<script setup lang="ts">
import { activiteIcons } from '~/components/fitness/icons.type'
import { activiteNames, estimateCalories, formatClock } from '~/utils/fitness'
import { getSortieElapsed, type Sortie } from '~/utils/seance'

const MIN_DURATION = 60

definePageMeta({
    layout: false,
    validate: ({ params }) => ['course', 'velo'].includes(String(params.kind)),
})

const kind = useRoute().params.kind as 'course' | 'velo'
const { data: settings } = await useFitnessSettings()

const now = useNow()
const dialog = useTemplateRef('dialog')
const isStopping = ref(false)
const { effort: sortie, forget } = useStoredEffort<Sortie>(
    `sortie-${kind}`,
    () => ({ startedAt: Date.now(), paused: 0, pausedAt: null })
)

const elapsed = computed(() =>
    sortie.value ? getSortieElapsed(sortie.value, now.value) : 0
)
const calories = computed(() =>
    estimateCalories(kind, elapsed.value, null, settings.value.weight)
)

const leave = async () => {
    forget()
    await navigateTo('/fitness/suivi')
}

const form = useItemForm('activites', leave, fitnessURL)

const togglePause = () => {
    if (!sortie.value) return

    const { pausedAt, paused, startedAt } = sortie.value
    const time = Date.now()

    sortie.value = pausedAt
        ? { startedAt, paused: paused + time - pausedAt, pausedAt: null }
        : { startedAt, paused, pausedAt: time }
}

const finish = () => {
    if (!sortie.value) return
    if (elapsed.value < MIN_DURATION) {
        isStopping.value = true
        return
    }

    // Le temps s'arrête pendant qu'on note la distance
    if (!sortie.value.pausedAt) togglePause()

    dialog.value?.open({ kind, duration: Math.round(elapsed.value) })
}
</script>

<style scoped>
main {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: calc(24px + env(safe-area-inset-top)) var(--page-margin)
        var(--bottom-margin);
    min-height: 100dvh;

    > * {
        text-align: center;
    }

    > dialog {
        text-align: left;
    }
}

.center {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;

    strong {
        font-family: var(--font-montserrat);
        font-size: 64px;
        font-variant-numeric: tabular-nums;
        letter-spacing: -0.03em;
        line-height: 1.2;
    }

    .icon {
        display: flex;
        border-radius: var(--radius-round);
        background-color: var(--color-amber-soft);
        padding: 32px;
    }
}

p {
    color: var(--color-text-soft);
    font-size: var(--text-note);
}

.actions {
    display: flex;
    gap: 12px;
}
</style>
