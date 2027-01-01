<template>
    <UiDialog v-model:open="open" :title="title">
        <p>
            Vous avez écrit en même temps. Quelle version garder comme page
            principale ?
        </p>

        <UiButton :disabled="loading" @click="emit('resolve', true)">
            Garder ma version
        </UiButton>
        <UiButton
            look="secondary"
            :disabled="loading"
            @click="emit('resolve', false)"
        >
            Prendre l'autre version
        </UiButton>

        <p class="details">
            L'autre version devient une sous-page, pour ne rien perdre.
        </p>
        <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>
    </UiDialog>
</template>

<script setup lang="ts">
import type { NoteDetail } from '~/utils/notes.type'

const props = defineProps<{
    other: NoteDetail | null
    loading: boolean
    errorMessage: string
}>()

const emit = defineEmits<{
    resolve: [isMine: boolean]
}>()

const open = ref(false)
const title = computed(
    () => `${props.other?.updatedBy ?? "L'autre"} vient de modifier cette page`
)

watch(
    () => props.other,
    (other) => {
        open.value = other !== null
    }
)
</script>

<style scoped>
.details,
.error {
    color: var(--color-text-soft);
    font-size: var(--text-note);
}

.error {
    color: var(--color-error);
}
</style>
