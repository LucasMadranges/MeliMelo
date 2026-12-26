<template>
    <component
        :is="clickable ? 'button' : 'div'"
        :type="clickable ? 'button' : undefined"
        class="row"
    >
        <UiAvatar :person="compte" :size="44" />

        <span class="text">
            <span class="name">
                {{ compte.firstName }} {{ compte.lastName }}
            </span>
            <span class="details" :class="{ short: clickable }">
                <slot />
            </span>
        </span>

        <span v-if="compte.role === 'admin'" class="badge">Admin</span>
        <ChevronRight v-if="clickable" class="chevron" :size="20" />
    </component>
</template>

<script setup lang="ts">
import { ChevronRight } from '@lucide/vue'
import type { Compte } from './compte.type'

defineProps<{
    compte: Compte
    clickable?: boolean
}>()
</script>

<style scoped>
.row {
    display: flex;
    align-items: center;
    gap: 12px;

    border: none;
    background: none;
    padding: 12px 0;
    width: 100%;
    text-align: left;

    .text {
        flex: 1;
        display: flex;
        flex-direction: column;
        min-width: 0;
        overflow-wrap: anywhere;
    }

    .name {
        font-weight: 500;
    }

    .details {
        color: var(--color-text-soft);
        font-size: var(--text-note);

        &.short {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
    }

    .badge {
        border-radius: var(--radius-round);
        background-color: var(--color-soft);
        padding: 4px 10px;
        font-size: var(--text-caption);
        font-weight: 500;
    }

    .chevron {
        color: var(--color-text-soft);
    }
}

button.row {
    cursor: pointer;
}
</style>
