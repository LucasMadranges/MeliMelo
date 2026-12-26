<template>
    <UiPage>
        <RecettesPlatForm @saved="openPlat" />
    </UiPage>
</template>

<script setup lang="ts">
const { refresh } = await usePlats()

const openPlat = async (id: number) => {
    await refresh()
    await navigateTo(`/recettes/plats/${id}`, { replace: true })
}
</script>
