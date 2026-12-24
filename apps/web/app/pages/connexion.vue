<template>
    <ConnexionPanel
        title="Content de te revoir"
        button="Se connecter"
        :error-message="errorMessage"
        :loading="loading"
        @submit="signIn"
    >
        <UiField label="E-mail" :invalid="!!errorMessage">
            <input v-model="email" type="email" autocomplete="email" required />
        </UiField>

        <UiField label="Mot de passe" :invalid="!!errorMessage">
            <input
                v-model="password"
                type="password"
                autocomplete="current-password"
                required
            />
        </UiField>
    </ConnexionPanel>
</template>

<script setup lang="ts">
const email = ref('')
const password = ref('')
const errorMessage = ref('')
const loading = ref(false)

const getErrorMessage = (error: { status: number; code?: string }) => {
    if (error.status === 401) return 'E-mail ou mot de passe incorrect'
    if (error.code === 'INVITATION_EXPIRED') {
        return 'Ton invitation a expiré, demande-en une nouvelle'
    }

    return 'Connexion impossible, réessaie plus tard'
}

const signIn = async () => {
    loading.value = true
    errorMessage.value = ''

    try {
        const { error } = await authClient.signIn.email({
            email: email.value,
            password: password.value,
        })

        if (error) {
            errorMessage.value = getErrorMessage(error)
            return
        }

        await navigateTo('/')
    } catch {
        errorMessage.value = 'Connexion impossible, réessaie plus tard'
    } finally {
        loading.value = false
    }
}
</script>
