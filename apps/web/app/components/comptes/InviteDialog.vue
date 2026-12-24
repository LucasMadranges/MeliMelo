<template>
    <UiDialog v-model:open="open" title="Inviter une personne">
        <form @submit.prevent="invite">
            <UiField label="Prénom">
                <input v-model="fields.firstName" maxlength="60" required />
            </UiField>

            <UiField label="Nom">
                <input v-model="fields.lastName" maxlength="60" required />
            </UiField>

            <UiField label="E-mail">
                <input v-model="fields.email" type="email" required />
            </UiField>

            <p>
                {{ fields.firstName.trim() || 'Cette personne' }} recevra un mot
                de passe temporaire par e-mail, valable 7 jours.
            </p>

            <p v-if="errorMessage" class="error" role="alert">
                {{ errorMessage }}
            </p>

            <UiButton type="submit" :disabled="loading">
                Envoyer l'invitation
            </UiButton>
        </form>
    </UiDialog>
</template>

<script setup lang="ts">
const open = defineModel<boolean>('open', { required: true })

const emit = defineEmits<{
    invited: [email: string]
}>()

const emptyFields = { firstName: '', lastName: '', email: '' }

const api = useApi('/api')
const fields = ref({ ...emptyFields })
const { errorMessage, loading, send } = useRequest()

watch(open, (isOpen) => {
    if (!isOpen) return

    fields.value = { ...emptyFields }
    errorMessage.value = ''
})

const invite = async () => {
    const isSent = await send(() =>
        api('comptes', { method: 'POST', body: fields.value })
    )

    if (!isSent) return

    open.value = false
    emit('invited', fields.value.email)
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
        overflow-wrap: anywhere;
    }

    .error {
        color: var(--color-error);
    }
}
</style>
