<template>
    <UiDialog v-model:open="form.isOpen" :title="title">
        <form @submit.prevent="emit('submit')">
            <slot />

            <span v-if="form.errorMessage" class="error" role="alert">
                {{ form.errorMessage }}
            </span>

            <div class="actions">
                <UiButton type="submit" :disabled="form.loading">
                    {{ form.id === null ? 'Ajouter' : 'Enregistrer' }}
                </UiButton>

                <UiButton
                    v-if="form.id !== null"
                    :look="confirming ? 'danger' : 'danger-text'"
                    :disabled="form.loading"
                    @click="remove"
                >
                    {{ confirming ? 'Confirmer la suppression' : 'Supprimer' }}
                </UiButton>
            </div>
        </form>
    </UiDialog>
</template>

<script setup lang="ts">
import type { BudgetForm } from '~/composables/useBudgetForm'

const props = defineProps<{
    title: string
    form: BudgetForm
}>()

const emit = defineEmits<{
    submit: []
}>()

const form = toRef(props, 'form')
const confirming = ref(false)

watch(
    () => props.form.isOpen,
    () => {
        confirming.value = false
    }
)

const remove = async () => {
    if (confirming.value) await props.form.remove()

    confirming.value = !confirming.value
}
</script>

<style scoped>
form {
    display: flex;
    flex-direction: column;
    gap: 20px;

    .error {
        color: var(--color-error);
        font-size: var(--text-note);
    }

    .actions {
        display: flex;
        flex-direction: column;
        gap: 16px;
    }
}
</style>
