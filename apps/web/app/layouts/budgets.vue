<template>
    <main>
        <div class="header">
            <UiLink class="link" href="/" aria-label="Accueil">
                <Home />
            </UiLink>

            <nav ref="navigation" class="navigation" aria-label="Budget">
                <NuxtLink
                    v-for="link in links"
                    :key="link.path"
                    :to="`/budgets/${link.path}`"
                >
                    {{ link.label }}
                </NuxtLink>
            </nav>
        </div>

        <div class="container">
            <slot />
        </div>
    </main>
</template>

<script setup lang="ts">
import { Home } from '@lucide/vue'

const links = [
    { label: 'Suivi', path: 'suivi' },
    { label: 'Transactions', path: 'transactions' },
    { label: 'Revenus', path: 'revenus' },
    { label: 'Pochettes', path: 'pochettes' },
    { label: 'Charges fixes', path: 'charges-fixes' },
    { label: 'Épargne', path: 'epargne' },
    { label: 'Paramètres', path: 'parametres' },
]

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
main {
    display: flex;
    flex-direction: column;
    min-height: 100dvh;

    .header {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 12px;

        .link {
            padding: 6px !important;
        }

        .navigation {
            display: flex;
            gap: 8px;
            margin: 0 -12px;
            padding: 0 12px;
            overflow-x: auto;
            scrollbar-width: none;

            a {
                flex-shrink: 0;
                border-radius: 100px;
                background-color: white;
                color: var(--color-black);
                padding: 11px 16px;
                text-decoration: none;

                &.router-link-active {
                    background-color: var(--color-black);
                    color: white;
                }
            }
        }
    }

    .container {
        flex: 1;
        background-color: white;
        border-top-left-radius: 32px;
        border-top-right-radius: 32px;
        padding: 16px;
    }
}
</style>
