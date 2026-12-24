<template>
    <main>
        <div class="header">
            <UiLink class="link" href="/">
                <Home />
            </UiLink>

            <div class="navigation">
                <NuxtLink to="/budgets/suivi">Suivi</NuxtLink>
            </div>
        </div>

        <div class="container">
            <slot />
        </div>
    </main>
</template>

<script setup lang="ts">
import { Home } from '@lucide/vue'
</script>

<style scoped>
main {
    .header {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 12px;

        .link {
            padding: 6px !important;
        }
    }

    .container {
        background-color: white;
        border-top-left-radius: 32px;
        border-top-right-radius: 32px;
        padding: 16px;
    }
}
</style>
