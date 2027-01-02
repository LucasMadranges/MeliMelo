<template>
    <main>
        <header>
            <div class="top">
                <img
                    src="/logos/logo-meli-melo-horizontal.svg"
                    alt="Méli Mélo"
                    height="32"
                />

                <NuxtLink v-if="me" to="/compte" aria-label="Mon compte">
                    <UiAvatar :person="me" :size="36" class="avatar" />
                </NuxtLink>
            </div>

            <div>
                <h1>Bonjour {{ me?.firstName }}</h1>
                <p>{{ formatDate(getToday()) }}</p>
            </div>
        </header>

        <div class="content">
            <UiFilters
                v-model="tab"
                label="Accueil"
                :options="tabs"
                class="tabs"
                fill
            />

            <div v-show="tab === 'raccourcis'" class="widgets">
                <AccueilWeather />
                <AccueilAnniversaires />
                <AccueilSemaine />
                <AccueilNotes />
            </div>
            <NavigationContainer v-show="tab === 'pages'" />
        </div>
    </main>
</template>

<script setup lang="ts">
const YEAR = 365 * 24 * 60 * 60

const tabs = [
    { value: 'raccourcis' as const, label: 'Raccourcis' },
    { value: 'pages' as const, label: 'Pages' },
]

const me = useMe()

// Le dernier onglet ouvert, gardé sur cet appareil
const saved = useCookie('accueil-onglet', { maxAge: YEAR, refresh: true })
const tab = ref(saved.value === 'pages' ? saved.value : 'raccourcis')

const save = () => {
    saved.value = tab.value
}

onMounted(save)
watch(tab, save)
</script>

<style scoped>
main {
    header {
        display: flex;
        flex-direction: column;
        gap: 12px;

        background-color: var(--color-primary);
        border-bottom-left-radius: var(--radius-panel);
        border-bottom-right-radius: var(--radius-panel);
        padding: calc(24px + env(safe-area-inset-top)) var(--page-margin) 24px;

        .top {
            display: flex;
            align-items: center;
            justify-content: space-between;

            img {
                display: block;
            }

            /* Zone de 44 px autour de l'avatar, alignée sur la marge */
            a {
                margin: -4px;
                border-radius: var(--radius-round);
                padding: 4px;
                color: var(--color-black);
                text-decoration: none;
            }

            .avatar {
                box-shadow: 0 0 0 2px white;
            }
        }

        h1 {
            overflow-wrap: anywhere;
        }

        p::first-letter {
            text-transform: uppercase;
        }
    }

    .content {
        display: flex;
        flex-direction: column;
        gap: 28px;
        padding: 24px var(--page-margin) var(--bottom-margin);
    }

    .widgets {
        display: flex;
        flex-direction: column;
        gap: 28px;
    }
}
</style>
