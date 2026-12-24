<template>
    <AnimauxPage :error="error">
        <div v-if="!error" class="empty">
            <span class="icon"><Cat :size="56" /></span>
            <h2>Pas encore de chat ici</h2>
            <p>
                Ajoute ton premier chat pour suivre son poids, ses soins et ses
                repas.
            </p>
            <UiButton @click="dialog?.open()">Ajouter un chat</UiButton>
        </div>

        <AnimauxChatDialog ref="dialog" />
    </AnimauxPage>
</template>

<script setup lang="ts">
import { Cat } from '@lucide/vue'

const dialog = useTemplateRef('dialog')
const { data: chats, error } = await useChats()

if (chats.value[0]) {
    await navigateTo(`/animaux/${chats.value[0].id}/fiche`, { replace: true })
}
</script>

<style scoped>
.empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    padding-top: 48px;
    text-align: center;

    .icon {
        display: flex;
        align-items: center;
        justify-content: center;

        border-radius: var(--radius-round);
        background-color: var(--color-rose-soft);
        width: 112px;
        height: 112px;
    }

    p {
        color: var(--color-text-soft);
        max-width: 300px;
    }

    .button {
        margin-top: 8px;
    }
}
</style>
