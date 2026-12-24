<template>
    <section>
        <h1>Notre bulle</h1>

        <form @submit.prevent="signIn">
            <label for="email">E-mail</label>
            <input
                id="email"
                v-model="email"
                type="email"
                autocomplete="email"
                required
            />

            <label for="password">Mot de passe</label>
            <input
                id="password"
                v-model="password"
                type="password"
                autocomplete="current-password"
                required
            />

            <span v-if="errorMessage" class="error" role="alert">
                {{ errorMessage }}
            </span>

            <button type="submit" :disabled="loading">Se connecter</button>
        </form>
    </section>
</template>

<script setup lang="ts">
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
section {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 24px;

    min-height: 100dvh;
    padding: 18px;

    form {
        display: flex;
        flex-direction: column;
        gap: 8px;

        background-color: white;
        border-radius: 32px;
        padding: 24px;
        width: 100%;
        max-width: 400px;

        input {
            border: 1px solid var(--color-border);
            border-radius: 12px;
            padding: 12px;
            margin-bottom: 8px;
            font-family: var(--font-family);
            font-size: var(--text-normal);
        }

        .error {
            color: var(--color-error);
            font-size: var(--text-note);
        }

        button {
            border: none;
            border-radius: 100px;
            background-color: var(--color-black);
            color: white;
            padding: 12px;
            margin-top: 8px;
            font-family: var(--font-family);
            font-size: var(--text-normal);
            cursor: pointer;

            &:disabled {
                opacity: 0.5;
                cursor: default;
            }
        }
    }
}
</style>
