<template>
    <main>
        <header>
            <div>
                <h1>Bonjour {{ me?.firstName }}</h1>
                <p>{{ formatDate(getToday()) }}</p>
            </div>

            <AccueilProfile />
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
        align-items: center;
        justify-content: space-between;
        gap: 12px;

        background-color: var(--color-primary);
        border-bottom-left-radius: var(--radius-panel);
        border-bottom-right-radius: var(--radius-panel);
        padding: calc(24px + env(safe-area-inset-top)) var(--page-margin) 24px;

        div {
            min-width: 0;
        }

        h1 {
            overflow-wrap: anywhere;
        }

        p::first-letter {
            text-transform: uppercase;
        }
    }

    .modules {
        padding: 24px var(--page-margin) var(--bottom-margin);
    }
}
</style>
