<template>
    <UiDialog v-model:open="open" title="Lancer une activité">
        <UiList>
            <UiIconRow
                v-for="kind in outings"
                :key="kind"
                :icon="activiteIcons[kind]"
                :name="activiteNames[kind]"
                :details="['Minuteur, distance et calories']"
                :href="`/fitness/sortie/${kind}`"
            />
            <UiIconRow
                v-for="programme in ready"
                :key="programme.id"
                :icon="activiteIcons.renfo"
                :name="programme.name"
                :details="[describeProgramme(programme, settings)]"
                :href="`/fitness/seance/${programme.id}`"
            />
        </UiList>
    </UiDialog>
</template>

<script setup lang="ts">
import { activiteNames, describeProgramme } from '~/utils/fitness'
import type { ParametresFitness, Programme } from '~/utils/fitness.type'
import { activiteIcons } from './icons.type'

const outings = ['course', 'velo'] as const

const props = defineProps<{
    programmes: Programme[]
    settings: ParametresFitness
}>()

const open = defineModel<boolean>('open', { required: true })
const ready = computed(() =>
    props.programmes.filter(({ exercices }) => exercices.length)
)
</script>
