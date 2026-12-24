<template>
    <UiDialog
        v-model:open="open"
        :title="compte?.invitedAt ? 'Invitation en attente' : 'Compte'"
    >
        <template v-if="compte">
            <UiList>
                <ComptesRow :compte="compte">{{ compte.email }}</ComptesRow>
            </UiList>

            <p>{{ description }}</p>

            <p v-if="errorMessage" class="error" role="alert">
                {{ errorMessage }}
            </p>

            <div v-if="!isMe" class="actions">
                <UiButton
                    v-if="compte.invitedAt"
                    :disabled="loading"
                    @click="resend"
                >
                    Renvoyer l'invitation
                </UiButton>

                <UiButton
                    :look="confirming ? 'danger' : 'danger-text'"
                    :disabled="loading"
                    @click="remove"
                >
                    {{ removeLabel }}
                </UiButton>
            </div>
        </template>
    </UiDialog>
</template>

<script setup lang="ts">
import type { Compte } from './compte.type'

const props = defineProps<{
    compte: Compte | null
}>()

const open = defineModel<boolean>('open', { required: true })

const emit = defineEmits<{
    resent: [email: string]
    removed: []
}>()

const api = useApi('/api')
const me = useMe()
const confirming = ref(false)
const { errorMessage, loading, send } = useRequest()

const isMe = computed(() => props.compte?.id === me.value?.id)

const description = computed(() => {
    const { invitedAt, expiresAt } = props.compte!

    if (invitedAt && expiresAt) {
        return `Envoyée le ${formatTimestamp(invitedAt)}, valable jusqu'au ${formatTimestamp(expiresAt)}. La renvoyer crée un nouveau mot de passe temporaire.`
    }

    return isMe.value
        ? "C'est ton compte, tu ne peux pas le supprimer."
        : 'Supprimer ce compte efface aussi son budget. Cette action est définitive.'
})

const removeLabel = computed(() => {
    if (confirming.value) return 'Confirmer la suppression'

    return props.compte?.invitedAt
        ? "Annuler l'invitation"
        : 'Supprimer le compte'
})

watch(open, () => {
    confirming.value = false
    errorMessage.value = ''
})

const resend = async () => {
    const { id, email } = props.compte!
    const isSent = await send(() =>
        api(`comptes/${id}/invitation`, { method: 'POST' })
    )

    if (!isSent) return

    open.value = false
    emit('resent', email)
}

const remove = async () => {
    if (!confirming.value) {
        confirming.value = true
        return
    }

    const { id } = props.compte!
    const isRemoved = await send(() =>
        api(`comptes/${id}`, { method: 'DELETE' })
    )

    confirming.value = false
    if (!isRemoved) return

    open.value = false
    emit('removed')
}
</script>

<style scoped>
p {
    color: var(--color-text-soft);
    font-size: var(--text-note);
}

.error {
    color: var(--color-error);
}

.actions {
    display: flex;
    flex-direction: column;
    gap: 16px;
}
</style>
