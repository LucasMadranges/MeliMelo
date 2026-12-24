<template>
    <main>
        <div class="home-content">
            <h1>Notre bulle</h1>

            <h2>Vendredi 16 octobre</h2>

            <span>{{ me?.firstName }} {{ me?.lastName }}</span>

            <span>Météo</span>

            <UiButton type="button" @click="signOut">
                <LogOut />
                Se déconnecter
            </UiButton>
        </div>

        <NavigationContainer />
    </main>
</template>

<script setup lang="ts">
import { LogOut } from '@lucide/vue'

const me = useMe()

const signOut = async () => {
    const { error } = await authClient.signOut()

    if (error) return

    me.value = null
    await navigateTo('/connexion')
}
</script>

<style scoped>
.home-content {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 12px;
}
</style>
