<template>
    <button
        class="open"
        type="button"
        aria-label="Ouvrir mon profil"
        @click="isOpen = true"
    >
        <img src="/logos/logo.svg" alt="" width="84" height="56" />
    </button>

    <UiDialog v-model:open="isOpen" title="Mon profil" hide-title>
        <div class="profile">
            <img src="/logos/logo.svg" alt="" width="112" height="75" />
            <h2>{{ me?.firstName }} {{ me?.lastName }}</h2>
            <span>{{ me?.email }}</span>
        </div>

        <p v-if="hasError" class="error" role="alert">
            Déconnexion impossible, réessaie plus tard
        </p>

        <UiButton look="secondary" @click="signOut">Se déconnecter</UiButton>
    </UiDialog>
</template>

<script setup lang="ts">
const me = useMe()
const isOpen = ref(false)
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
.open {
    flex-shrink: 0;
    border: none;
    background: none;
    cursor: pointer;
}

img {
    display: block;
}

.profile {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    text-align: center;
    overflow-wrap: anywhere;

    img {
        margin-bottom: 16px;
    }

    span {
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
    text-align: center;
}
</style>
