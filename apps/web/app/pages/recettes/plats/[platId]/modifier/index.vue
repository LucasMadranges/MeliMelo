<template>
    <UiPage :error="error">
        <RecettesPlatForm
            v-if="plat"
            :plat="plat"
            @saved="goBack"
            @removed="openPlats"
        />
    </UiPage>
</template>

<script setup lang="ts">
const { plat, error, refresh } = await usePlat()
const router = useRouter()

const goBack = async (id: number) => {
    await refresh()

    if (router.options.history.state.back) router.back()
    else await navigateTo(`/recettes/plats/${id}`, { replace: true })
}

const openPlats = async () => {
    await navigateTo('/recettes/plats', { replace: true })
    await refresh()
}
</script>
