<template>
    <UiPage :error="error">
        <div v-if="!plats.length && !error" class="empty">
            <RecettesPhoto class="icon" :photo-id="null" :icon-size="56" />
            <h2>Tous vos plats au même endroit</h2>
            <p>
                Ajoute un premier plat avec ses ingrédients et ses étapes. Tu
                pourras ensuite le placer dans la semaine.
            </p>
            <UiButton :href="newPath">Ajouter un plat</UiButton>
        </div>

        <template v-else-if="!error">
            <RecettesSearch
                v-model="query"
                label="Chercher un plat ou un ingrédient"
            />

            <UiFilters
                v-model="filter"
                label="Filtrer les plats"
                :options="filters"
            />

            <div v-if="found.length" class="plats">
                <RecettesPlatCard
                    v-for="plat in found"
                    :key="plat.id"
                    :plat="plat"
                />
            </div>
            <p v-else>Aucun plat trouvé.</p>

            <UiButton :href="newPath">Ajouter un plat</UiButton>
        </template>
    </UiPage>
</template>

<script setup lang="ts">
import { filterPlats } from '~/utils/recettes'
import type { PlatFilter } from '~/utils/recettes.type'

const newPath = '/recettes/plats/nouveau'
const filters: { value: PlatFilter; label: string }[] = [
    { value: 'tous', label: 'Tous' },
    { value: 'favoris', label: 'Favoris' },
    { value: 'entree', label: 'Entrées' },
    { value: 'plat', label: 'Plats' },
    { value: 'dessert', label: 'Desserts' },
]

const { data: plats, error } = await usePlats()

const query = ref('')
const filter = ref<PlatFilter>('tous')
const found = computed(() =>
    filterPlats(plats.value, query.value, filter.value)
)
</script>

<style scoped>
.empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    padding-top: 24px;
    text-align: center;

    .icon {
        border-radius: var(--radius-round);
        width: 112px;
        height: 112px;
    }

    p {
        color: var(--color-text-soft);
        max-width: 320px;
    }

    .button {
        margin-top: 8px;
    }
}

.plats {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(150px, 45%), 1fr));
    gap: 12px;
}
</style>
