<template>
    <UiDialog v-model:open="open" title="Arrêter maintenant ?">
        <p>{{ description }}</p>

        <span v-if="errorMessage" class="error" role="alert">
            {{ errorMessage }}
        </span>

        <div class="actions">
            <UiButton :disabled="loading" @click="emit('stop')">
                {{ canSave ? 'Arrêter et enregistrer' : 'Arrêter' }}
            </UiButton>
            <UiButton look="secondary" @click="open = false">
                Continuer
            </UiButton>
        </div>
    </UiDialog>
</template>

<script setup lang="ts">
defineProps<{
    description: string
    canSave?: boolean
    loading?: boolean
    errorMessage?: string
}>()

const emit = defineEmits<{
    stop: []
}>()

const open = defineModel<boolean>('open', { required: true })
</script>

<style scoped>
.actions {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
