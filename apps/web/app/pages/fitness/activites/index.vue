<template>
    <FitnessPage :error="error">
        <p v-if="!activites.length && !error">
            Tes activités apparaîtront ici.
        </p>

        <UiList
            v-for="group in groups"
            :key="group.start"
            :title="formatWeek(group.start, today)"
        >
            <FitnessActiviteRow
                v-for="activite in group.activites"
                :key="activite.id"
                :activite="activite"
                @click="dialog?.open(activite)"
            />
        </UiList>

        <UiButton @click="dialog?.open()">Ajouter à la main</UiButton>

        <FitnessActiviteDialog
            ref="dialog"
            :form="form"
            :weight="settings.weight"
        />
    </FitnessPage>
</template>

<script setup lang="ts">
import { formatWeek, groupByWeek } from '~/utils/fitness'
import type { Activite } from '~/utils/fitness.type'
import { getToday } from '~/utils/month'

const [{ data: activites, error, refresh }, { data: settings }] =
    await Promise.all([
        useFitnessItems<Activite>('activites'),
        useFitnessSettings(),
    ])

const today = getToday()
const dialog = useTemplateRef('dialog')
const form = useItemForm('activites', refresh, fitnessURL)
const groups = computed(() => groupByWeek(activites.value))
</script>
