<template>
    <p v-if="weather && sky">
        <component :is="sky.icon" aria-hidden="true" />
        {{ weather.temperature }}&nbsp;°C, {{ sky.label }}
    </p>
</template>

<script setup lang="ts">
import type { Weather } from './weather.type'

const api = useApi('/api')

// En cas d'erreur, l'accueil s'affiche simplement sans météo
const { data } = await useAsyncData('weather', () =>
    api<{ weather: Weather | null }>('weather')
)

const weather = computed(() => data.value?.weather)
const sky = computed(
    () => weather.value && getSky(weather.value.code, weather.value.isDay)
)
</script>

<style scoped>
p {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 500;
}
</style>
