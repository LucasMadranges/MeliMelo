<template>
    <nav ref="navigation" :aria-label="label" :class="{ fill }">
        <NuxtLink v-for="link in links" :key="link.path" :to="link.path">
            {{ link.label }}
        </NuxtLink>
    </nav>
</template>

<script setup lang="ts">
defineProps<{
    label: string
    links: { label: string; path: string }[]
    // Partage toute la largeur, quand il y a peu d'onglets
    fill?: boolean
}>()

const route = useRoute()
const navigation = useTemplateRef('navigation')

// Garde l'onglet actif visible sur téléphone
const showActiveLink = () => {
    navigation.value
        ?.querySelector('.router-link-active')
        ?.scrollIntoView({ inline: 'center', block: 'nearest' })
}

onMounted(showActiveLink)
watch(() => route.path, showActiveLink, { flush: 'post' })
</script>

<style scoped>
nav {
    display: flex;
    gap: 8px;
    margin: 0 -24px;
    padding: 0 24px;
    overflow-x: auto;
    scrollbar-width: none;

    &.fill a {
        flex: 1;
    }

    a {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;

        border-radius: var(--radius-round);
        background-color: var(--color-card);
        color: var(--color-black);
        padding: 0 16px;
        height: 44px;
        font-size: var(--text-note);
        font-weight: 500;
        text-decoration: none;

        &:focus-visible {
            outline-offset: -2px;
        }

        &.router-link-active {
            background-color: var(--color-black);
            color: white;
        }
    }
}
</style>
