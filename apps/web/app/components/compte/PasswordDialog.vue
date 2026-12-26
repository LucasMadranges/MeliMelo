<template>
    <UiDialog v-model:open="open" title="Modifier le mot de passe">
        <form @submit.prevent="save">
            <UiField label="Mot de passe actuel">
                <input
                    v-model="fields.currentPassword"
                    type="password"
                    autocomplete="current-password"
                    required
                />
            </UiField>

            <UiField label="Nouveau mot de passe">
                <input
                    v-model="fields.password"
                    type="password"
                    autocomplete="new-password"
                    minlength="8"
                    maxlength="128"
                    required
                />
            </UiField>

            <UiField label="Confirme le mot de passe">
                <input
                    v-model="fields.confirmation"
                    type="password"
                    autocomplete="new-password"
                    required
                />
            </UiField>

            <p>
                8&nbsp;caractères au minimum. Tes autres appareils seront
                déconnectés.
            </p>

            <p v-if="errorMessage" class="error" role="alert">
                {{ errorMessage }}
            </p>

            <UiButton type="submit" :disabled="loading">Enregistrer</UiButton>
        </form>
    </UiDialog>
</template>

<script setup lang="ts">
const open = defineModel<boolean>('open', { required: true })

const emit = defineEmits<{
    saved: []
}>()

const emptyFields = { currentPassword: '', password: '', confirmation: '' }

const api = useApi('/api/me')
const fields = ref({ ...emptyFields })
const { errorMessage, loading, send } = useRequest()

watch(open, () => {
    fields.value = { ...emptyFields }
    errorMessage.value = ''
})

const save = async () => {
    const { confirmation, ...body } = fields.value

    if (body.password !== confirmation) {
        errorMessage.value = 'Les deux mots de passe sont différents'
        return
    }

    const isSaved = await send(() => api('password', { method: 'PUT', body }))

    if (!isSaved) return

    open.value = false
    emit('saved')
}
</script>

<style scoped>
form {
    display: flex;
    flex-direction: column;
    gap: 16px;

    p {
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }

    .error {
        color: var(--color-error);
    }
}
</style>
