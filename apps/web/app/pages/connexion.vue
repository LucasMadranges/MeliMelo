<template>
    <main>
        <div class="brand">
            <ConnexionLogo class="logo" />
        </div>

        <form @submit.prevent="signIn">
            <h1>Content de te revoir</h1>

            <UiField label="E-mail" :invalid="!!errorMessage">
                <input
                    v-model="email"
                    type="email"
                    autocomplete="email"
                    required
                />
            </UiField>

            <UiField label="Mot de passe" :invalid="!!errorMessage">
                <input
                    v-model="password"
                    type="password"
                    autocomplete="current-password"
                    required
                />
            </UiField>

            <p v-if="errorMessage" class="error" role="alert">
                <CircleAlert :size="20" />
                {{ errorMessage }}
            </p>

            <UiButton type="submit" :disabled="loading">Se connecter</UiButton>
        </form>
    </main>
</template>

<script setup lang="ts">
import { CircleAlert } from '@lucide/vue'

const email = ref('')
const password = ref('')
const errorMessage = ref('')
const loading = ref(false)

const signIn = async () => {
    loading.value = true
    errorMessage.value = ''

    try {
        const { error } = await authClient.signIn.email({
            email: email.value,
            password: password.value,
        })

        if (error) {
            errorMessage.value =
                error.status === 401
                    ? 'E-mail ou mot de passe incorrect'
                    : 'Connexion impossible, réessaie plus tard'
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

<style scoped>
main {
    display: flex;
    flex-direction: column;
    background-color: var(--color-primary);
    min-height: 100dvh;

    .brand {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: calc(24px + env(safe-area-inset-top)) 24px 24px;

        .logo {
            width: 230px;
        }
    }

    form {
        display: flex;
        flex-direction: column;
        gap: 24px;

        background-color: var(--color-background);
        border-top-left-radius: var(--radius-panel);
        border-top-right-radius: var(--radius-panel);
        padding: 24px 24px var(--bottom-margin);
    }

    h1 {
        font-size: var(--text-secondary-header);
        font-weight: 600;
    }

    .error {
        display: flex;
        align-items: center;
        gap: 8px;
        color: var(--color-error);
        font-size: var(--text-note);
        font-weight: 500;
    }

    @media (min-width: 600px) {
        align-items: center;
        justify-content: center;

        .brand {
            flex: none;
        }

        form {
            border-radius: var(--radius-panel);
            padding: 24px;
            width: 400px;
        }
    }
}
</style>
