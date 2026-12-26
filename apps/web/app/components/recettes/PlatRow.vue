<template>
    <button type="button">
        <RecettesPhoto class="photo" :photo-id="photoId" />
        <span class="text">
            <strong>{{ name }}</strong>
            <span>{{ details }}</span>
        </span>
        <slot />
    </button>
</template>

<script setup lang="ts">
defineProps<{
    photoId: number | null
    name: string
    details?: string
}>()
</script>

<style scoped>
button {
    display: flex;
    align-items: center;
    gap: 12px;

    border: none;
    background: none;
    padding: 12px 0;
    width: 100%;
    text-align: left;
    cursor: pointer;

    &:disabled {
        cursor: default;
    }
}

.photo {
    border-radius: var(--radius-field);
    width: 44px;
    height: 44px;
}

.text {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow-wrap: anywhere;

    strong {
        font-weight: 500;
    }

    span {
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }
}
</style>
