<template>
    <main>
        <UiHeader title="Utilisateurs" class="header">
            <template #left>
                <UiLink href="/" aria-label="Accueil">
                    <House :size="20" />
                </UiLink>
            </template>
        </UiHeader>

        <slot />
    </main>
</template>

<script setup lang="ts">
import { House } from '@lucide/vue'
</script>

<style scoped>
main {
    min-height: 100dvh;

    .header {
        border-bottom-left-radius: var(--radius-panel);
        border-bottom-right-radius: var(--radius-panel);
        padding-bottom: 24px;
    }
}
</style>
