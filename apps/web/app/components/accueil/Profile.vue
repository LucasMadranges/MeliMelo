<template>
    <button
        class="open"
        type="button"
        aria-label="Ouvrir mon profil"
        @click="isOpen = true"
    >
        <img src="/logos/logo.svg" alt="" width="84" height="56" />
    </button>

    <UiDialog v-model:open="isOpen" title="Mon profil" hide-title>
        <div class="profile">
            <img src="/logos/logo.svg" alt="" width="112" height="75" />
            <h2>{{ me?.firstName }} {{ me?.lastName }}</h2>
            <span>{{ me?.email }}</span>
        </div>

        <AccueilSignOut />
    </UiDialog>
</template>

<script setup lang="ts">
const me = useMe()
const isOpen = ref(false)
</script>

<style scoped>
.open {
    flex-shrink: 0;
    border: none;
    background: none;
    cursor: pointer;
}

img {
    display: block;
}

.profile {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    text-align: center;
    overflow-wrap: anywhere;

    img {
        margin-bottom: 16px;
    }

    span {
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }
}
</style>
