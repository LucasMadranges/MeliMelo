<template>
    <ConnexionPanel
        title="Choisis ton mot de passe"
        button="Enregistrer"
        :error-message="errorMessage"
        :loading="loading"
        @submit="save"
    >
        <p>
            Il remplace ton mot de passe temporaire. 8&nbsp;caractères au
            minimum.
        </p>

        <UiField label="Nouveau mot de passe" :invalid="!!errorMessage">
            <input
                v-model="password"
                type="password"
                autocomplete="new-password"
                minlength="8"
                maxlength="128"
                required
            />
        </UiField>

        <UiField label="Confirme le mot de passe" :invalid="!!errorMessage">
            <input
                v-model="confirmation"
                type="password"
                autocomplete="new-password"
                required
            />
        </UiField>
    </ConnexionPanel>
</template>

<script setup lang="ts">
const api = useApi('/api/me')
const me = useMe()
const password = ref('')
const confirmation = ref('')
const { errorMessage, loading, send } = useRequest()

const save = async () => {
    if (password.value !== confirmation.value) {
        errorMessage.value = 'Les deux mots de passe sont différents'
        return
    }

    const isSaved = await send(() =>
        api('password', { method: 'POST', body: { password: password.value } })
    )

    if (!isSaved || !me.value) return

    me.value = { ...me.value, mustChangePassword: false }
    await navigateTo('/')
}
</script>

<style scoped>
p {
    color: var(--color-text-soft);
}
</style>
