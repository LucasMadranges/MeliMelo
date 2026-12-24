<template>
    <UiDialog v-model:open="open" :title="soin?.name ?? 'Soin'">
        <form v-if="soin" @submit.prevent="markDone">
            <p :class="{ late: soin.date < today }">{{ status }}</p>

            <UiField label="Fait le">
                <input v-model="date" type="date" :max="today" required />
            </UiField>

            <p v-if="soin.repeatMonths && date">
                Le prochain sera prévu le
                {{ formatDateNear(addMonths(date, soin.repeatMonths), today) }}.
            </p>

            <p v-if="errorMessage" class="late" role="alert">
                {{ errorMessage }}
            </p>

            <div class="actions">
                <UiButton type="submit" :disabled="loading">
                    C'est fait
                </UiButton>
                <UiButton look="secondary" @click="edit">Modifier</UiButton>
            </div>
        </form>
    </UiDialog>
</template>

<script setup lang="ts">
import type { Soin } from '~/utils/animaux.type'

const props = defineProps<{
    soin: Soin | null
}>()

const open = defineModel<boolean>('open', { required: true })

const emit = defineEmits<{
    done: []
    edit: [soin: Soin]
}>()

const today = getToday()
const api = useApi('/api/animaux')
const route = useRoute()
const { errorMessage, loading, send } = useRequest()
const date = ref(today)

const status = computed(() => {
    const planned = props.soin!.date
    const countdown = formatCountdown(planned, today)

    if (planned < today) return `En retard de ${countdown}`
    if (countdown.endsWith('jours')) return `Prévu dans ${countdown}`

    return `Prévu ${countdown.toLowerCase()}`
})

watch(open, () => {
    date.value = today
    errorMessage.value = ''
})

const markDone = async () => {
    const path = `chats/${route.params.chatId}/soins/${props.soin!.id}/fait`
    const isDone = await send(() =>
        api(path, { method: 'POST', body: { date: date.value } })
    )

    if (!isDone) return

    open.value = false
    emit('done')
}

const edit = () => {
    open.value = false
    emit('edit', props.soin!)
}
</script>

<style scoped>
form {
    display: flex;
    flex-direction: column;
    gap: 20px;

    p {
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }

    .late {
        color: var(--color-error);
        font-weight: 500;
    }

    .actions {
        display: flex;
        flex-direction: column;
        gap: 16px;
    }
}
</style>
