<template>
    <main>
        <header>
            <div class="identity">
                <div>
                    <h1>Bonjour {{ me?.firstName }}</h1>
                    <p class="date">{{ formatDate(getToday()) }}</p>
                </div>

                <AccueilProfile />
            </div>

            <AccueilWeather />
        </header>

        <NavigationContainer class="modules" />
    </main>
</template>

<script setup lang="ts">
const me = useMe()
</script>

<style scoped>
main {
    header {
        display: flex;
        flex-direction: column;
        gap: 20px;

        background-color: var(--color-primary);
        border-bottom-left-radius: var(--radius-panel);
        border-bottom-right-radius: var(--radius-panel);
        padding: calc(24px + env(safe-area-inset-top)) var(--page-margin) 24px;

        .identity {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;

            div {
                min-width: 0;
            }
        }

        h1 {
            overflow-wrap: anywhere;
        }

        .date::first-letter {
            text-transform: uppercase;
        }
    }

    .modules {
        padding: 24px var(--page-margin) var(--bottom-margin);
    }
}
</style>
