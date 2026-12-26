<template>
    <UiDialog v-model:open="open" :title="title">
        <template v-if="plats.length">
            <RecettesSearch v-model="query" label="Chercher un plat" />

            <UiList v-if="found.length">
                <RecettesPlatRow
                    v-for="plat in found"
                    :key="plat.id"
                    :photo-id="plat.photoId"
                    :name="plat.name"
                    :details="getTotalTime(plat)"
                    :disabled="loading"
                    @click="emit('choose', plat)"
                />
            </UiList>
            <p v-else>Aucun plat trouvé.</p>
        </template>

        <template v-else>
            <p>Ajoute d'abord un plat pour pouvoir le prévoir.</p>
            <UiButton href="/recettes/plats/nouveau">Ajouter un plat</UiButton>
        </template>

        <span v-if="errorMessage" class="error" role="alert">
            {{ errorMessage }}
        </span>
    </UiDialog>
</template>

<script setup lang="ts">
import { filterPlats, getTotalTime } from '~/utils/recettes'
import type { Plat } from '~/utils/recettes.type'

const props = defineProps<{
    title: string
    plats: Plat[]
    loading?: boolean
    errorMessage?: string
}>()

const emit = defineEmits<{
    choose: [plat: Plat]
}>()

const open = defineModel<boolean>('open', { required: true })
const query = ref('')
const found = computed(() => filterPlats(props.plats, query.value))

watch(open, () => {
    query.value = ''
})
</script>

<style scoped>
.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
