<template>
    <UiDialog v-model:open="form.isOpen" :title="title">
        <form @submit.prevent="emit('submit')">
            <slot />

            <span v-if="form.errorMessage" class="error" role="alert">
                {{ form.errorMessage }}
            </span>

            <button class="save" type="submit" :disabled="form.loading">
                Enregistrer
            </button>

            <button
                v-if="form.id !== null"
                class="remove"
                type="button"
                :disabled="form.loading"
                @click="remove"
            >
                {{ confirming ? 'Confirmer la suppression' : 'Supprimer' }}
            </button>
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
    gap: 14px;

    .error {
        color: var(--color-error);
        font-size: var(--text-note);
    }

    button {
        border: none;
        border-radius: 100px;
        padding: 14px;
        font-family: var(--font-family);
        font-size: var(--text-normal);
        cursor: pointer;

        &:disabled {
            opacity: 0.5;
            cursor: default;
        }
    }

    .save {
        background-color: var(--color-black);
        color: white;
    }

    .remove {
        background-color: transparent;
        color: var(--color-error);
    }
}
</style>
