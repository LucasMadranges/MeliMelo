<template>
    <div class="row" :style="{ paddingLeft: `${level * 32}px` }">
        <component
            :is="href ? NuxtLink : 'button'"
            :to="href"
            :type="href ? undefined : 'button'"
            class="page"
        >
            <span class="icon" aria-hidden="true">
                <template v-if="icon">{{ icon }}</template>
                <FileText v-else :size="22" />
            </span>

            <span class="text">
                <span class="name">{{ name }}</span>
                <span v-if="details" class="details">{{ details }}</span>
            </span>
        </component>

        <slot />
    </div>
</template>

<script setup lang="ts">
import { FileText } from '@lucide/vue'
import { NuxtLink } from '#components'

withDefaults(
    defineProps<{
        name: string
        icon?: string | null
        details?: string | null
        level?: number
        // Sans adresse, c'est un bouton
        href?: string
    }>(),
    { icon: null, details: null, level: 0, href: undefined }
)
</script>

<style scoped>
.row {
    display: flex;
    align-items: center;
    color: var(--color-text-soft);
}

.page {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 12px;

    border: none;
    background: none;
    padding: 10px 0;
    min-width: 0;
    min-height: 48px;
    color: var(--color-black);
    text-align: left;
    text-decoration: none;
    cursor: pointer;
}

.icon {
    display: flex;
    justify-content: center;
    flex-shrink: 0;
    width: 28px;
    color: var(--color-text-soft);
    font-size: 22px;
    line-height: 1;
}

.text {
    display: flex;
    flex-direction: column;
    min-width: 0;
    line-height: 1.5;
    overflow-wrap: anywhere;
}

.name {
    font-weight: 500;
}

.details {
    color: var(--color-text-soft);
    font-size: var(--text-note);
}
</style>
