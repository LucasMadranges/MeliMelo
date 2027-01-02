<template>
    <UiDialog v-model:open="open" :title="`Plus de « ${medicament.name} » ?`">
        <p class="help">
            Ajoute-le aux courses pour en reprendre la prochaine fois.
        </p>

        <UiButton :disabled="loading" @click="finish">
            Ajouter aux courses
        </UiButton>
        <UiButton look="secondary" :disabled="loading" @click="remove">
            Retirer de la pharmacie
        </UiButton>

        <p v-if="errorMessage" class="error" role="alert">
            {{ errorMessage }}
        </p>
    </UiDialog>
</template>

<script setup lang="ts">
import type { Medicament } from '~/utils/pharmacie.type'

const props = defineProps<{
    medicament: Medicament
    refresh: () => Promise<unknown>
}>()

const emit = defineEmits<{
    removed: []
}>()

const open = defineModel<boolean>('open', { required: true })
const api = useApi(pharmacieURL)
const { errorMessage, loading, send } = useRequest()

watch(open, () => {
    errorMessage.value = ''
})

const finish = async () => {
    const isDone = await send(async () => {
        await api(`${props.medicament.id}/fin`, { method: 'POST' })
        await props.refresh()
    })

    if (isDone) open.value = false
}

const remove = async () => {
    const isRemoved = await send(() =>
        api(`${props.medicament.id}`, { method: 'DELETE' })
    )

    if (isRemoved) emit('removed')
}
</script>

<style scoped>
.help {
    color: var(--color-text-soft);
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
