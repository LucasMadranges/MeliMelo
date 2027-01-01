<template>
    <UiDialog v-model:open="open" title="Ranger les courses">
        <p class="help">
            Choisis ce qui va dans Frigo. Touche l'endroit pour le changer.
        </p>

        <UiList>
            <div v-for="item in items" :key="item.id" class="item">
                <UiCheckbox
                    :model-value="item.place !== null"
                    @update:model-value="
                        item.place = $event ? item.usualPlace : null
                    "
                >
                    <span class="name">
                        {{ item.name }}
                        <span v-if="item.quantity !== null" class="details">
                            {{ formatQuantity(item.quantity, item.unit) }}
                        </span>
                    </span>
                </UiCheckbox>

                <select
                    v-model="item.place"
                    :aria-label="`Endroit pour ${item.name}`"
                >
                    <option
                        v-for="(label, place) in places"
                        :key="place"
                        :value="place"
                    >
                        {{ label }}
                    </option>
                    <option :value="null">Ne pas ranger</option>
                </select>
            </div>
        </UiList>

        <span v-if="errorMessage" class="error" role="alert">
            {{ errorMessage }}
        </span>

        <UiButton v-if="count" :disabled="loading" @click="store">
            Ranger {{ plural(count, 'produit') }}
        </UiButton>
        <UiButton
            :look="count ? 'secondary' : 'primary'"
            :disabled="loading"
            @click="empty"
        >
            {{ count ? 'Vider le panier sans ranger' : 'Vider le panier' }}
        </UiButton>
    </UiDialog>
</template>

<script setup lang="ts">
import type { Article, KnownIngredient } from '~/utils/courses.type'
import { plural } from '~/utils/fitness'
import { findPlace, places } from '~/utils/frigo'
import type { Place } from '~/utils/frigo.type'
import { formatQuantity } from '~/utils/recettes'

const props = defineProps<{
    basket: Article[]
    known: KnownIngredient[]
    refresh: () => Promise<unknown>
}>()

const open = defineModel<boolean>('open', { required: true })
const api = useApi(coursesURL)
const { errorMessage, loading, send } = useRequest()

// Figé à l'ouverture : ce que l'autre ajoute au panier entre-temps y reste
const items = ref<(Article & { place: Place | null; usualPlace: Place })[]>([])
const count = computed(
    () => items.value.filter(({ place }) => place !== null).length
)

watch(open, (isOpen) => {
    if (!isOpen) return

    errorMessage.value = ''
    items.value = props.basket.map((article) => {
        const place = findPlace(props.known, article.name)

        return { ...article, place, usualPlace: place ?? 'placards' }
    })
})

const finish = async (getPlace: (place: Place | null) => Place | null) => {
    const isDone = await send(async () => {
        await api('rangement', {
            method: 'POST',
            body: {
                articles: items.value.map(({ id, place }) => ({
                    id,
                    place: getPlace(place),
                })),
            },
        })
        await props.refresh()
    })

    if (isDone) open.value = false
}

const store = () => finish((place) => place)
const empty = () => finish(() => null)
</script>

<style scoped>
.help,
.details {
    color: var(--color-text-soft);
}

.item {
    display: flex;
    align-items: center;
    gap: 12px;
}

.name {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
}

.details {
    display: block;
    font-size: var(--text-note);
}

/* Flèche ChevronDown de Lucide */
select {
    appearance: none;
    flex-shrink: 0;
    border: none;
    border-radius: var(--radius-round);
    background: var(--color-soft)
        url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%231f1a14' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")
        no-repeat right 8px center;
    padding: 8px 28px 8px 12px;
    min-height: 44px;
    font-size: var(--text-note);
    font-weight: 500;
    cursor: pointer;
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
