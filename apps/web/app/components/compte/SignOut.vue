<template>
    <div class="sign-out">
        <p v-if="hasError" role="alert">
            Déconnexion impossible, réessaie plus tard
        </p>

        <UiButton look="secondary" @click="signOut">Se déconnecter</UiButton>
    </div>
</template>

<script setup lang="ts">
const me = useMe()
const hasError = ref(false)

const signOut = async () => {
    hasError.value = false

    try {
        const { error } = await authClient.signOut()

        if (error) throw error
    } catch {
        hasError.value = true
        return
    }

    me.value = null
    await navigateTo('/connexion')
}
</script>

<style scoped>
.sign-out {
    display: flex;
    flex-direction: column;
    gap: 12px;

    p {
        color: var(--color-error);
        font-size: var(--text-note);
        text-align: center;
    }
}
</style>
