<template>
    <component
        :is="href ? NuxtLink : 'button'"
        :to="href"
        :type="href ? undefined : type"
        class="button"
        :class="look"
    >
        <slot></slot>
    </component>
</template>

<script setup lang="ts">
import { NuxtLink } from '#components'

withDefaults(
    defineProps<{
        type?: 'button' | 'submit'
        look?: 'primary' | 'secondary' | 'danger' | 'danger-text'
        href?: string
    }>(),
    { type: 'button', look: 'primary', href: undefined }
)
</script>

<style scoped>
.button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;

    border: none;
    border-radius: var(--radius-round);
    background-color: var(--color-black);
    color: white;
    padding: 12px 24px;
    width: 100%;
    min-height: 56px;
    font-weight: 500;
    text-decoration: none;
    cursor: pointer;
    transition: scale 120ms ease-out;

    &:active {
        scale: 0.97;
    }

    &:disabled {
        opacity: 0.5;
        cursor: default;
    }

    &.secondary {
        background-color: var(--color-soft);
        color: var(--color-black);
    }

    &.danger {
        background-color: var(--color-error);
    }

    &.danger-text {
        background-color: transparent;
        color: var(--color-error);
    }
}
</style>
