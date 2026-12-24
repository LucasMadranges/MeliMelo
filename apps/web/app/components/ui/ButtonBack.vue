<template>
    <button type="button" aria-label="Retour" @click="goBack">
        <ArrowLeft :size="20" />
    </button>
</template>

<script setup lang="ts">
import { ArrowLeft } from '@lucide/vue'

const props = defineProps<{
    // Page à ouvrir si on est arrivé directement ici
    fallback: string
}>()

const router = useRouter()

const goBack = () => {
    if (router.options.history.state.back) router.back()
    else navigateTo(props.fallback)
}
</script>

<style scoped>
button {
    display: flex;
    border: none;
    border-radius: var(--radius-round);
    background-color: var(--color-card);
    padding: 12px;
    cursor: pointer;
}
</style>
