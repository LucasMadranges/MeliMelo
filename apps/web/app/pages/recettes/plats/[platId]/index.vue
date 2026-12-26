<template>
    <div>
        <div class="hero" :class="{ short: !plat?.photoId }">
            <RecettesPhoto
                class="photo"
                :photo-id="plat?.photoId ?? null"
                :icon-size="56"
            />

            <div class="buttons">
                <UiButtonBack fallback="/recettes/plats" />

                <div v-if="plat">
                    <button
                        type="button"
                        class="favorite"
                        :aria-pressed="plat.favorite"
                        aria-label="Favori"
                        :disabled="loading"
                        @click="toggleFavorite"
                    >
                        <Heart
                            :size="20"
                            :fill="plat.favorite ? 'currentColor' : 'none'"
                        />
                    </button>
                    <UiLink
                        :href="`/recettes/plats/${plat.id}/modifier`"
                        aria-label="Modifier"
                    >
                        <Pencil :size="20" />
                    </UiLink>
                </div>
            </div>
        </div>

        <div class="content">
            <p v-if="error" class="error" role="alert">
                Impossible de charger la page, réessaie plus tard.
            </p>

            <template v-if="plat">
                <div class="title">
                    <h1>{{ plat.name }}</h1>
                    <span>
                        <Clock :size="16" />
                        {{ describePlat(plat) }}
                    </span>
                </div>

                <span v-if="errorMessage" class="error" role="alert">
                    {{ errorMessage }}
                </span>

                <RecettesServings v-model="servings" />

                <section v-if="ingredients.length">
                    <h2>Ingrédients</h2>
                    <RecettesIngredients :ingredients="ingredients" />
                </section>

                <section v-if="plat.etapes.length">
                    <h2>Étapes</h2>
                    <ol>
                        <li v-for="(etape, index) in plat.etapes" :key="index">
                            <span class="number">{{ index + 1 }}</span>
                            <p>{{ etape }}</p>
                        </li>
                    </ol>
                </section>

                <div class="actions">
                    <UiButton
                        v-if="plat.etapes.length"
                        :href="`/recettes/cuisiner/${plat.id}?personnes=${servings}`"
                    >
                        Commencer à cuisiner
                    </UiButton>
                    <UiButton look="secondary" @click="isPlanning = true">
                        Ajouter au planning
                    </UiButton>
                </div>

                <RecettesPlanDialog
                    v-model:open="isPlanning"
                    :plat="plat"
                    :plats="plats"
                    :initial-servings="servings"
                />
            </template>
        </div>
    </div>
</template>

<script setup lang="ts">
import { Clock, Heart, Pencil } from '@lucide/vue'
import { describePlat, scaleQuantity } from '~/utils/recettes'

const api = useApi(recettesURL)
const [{ plat, error, refresh }, { data: plats }] = await Promise.all([
    usePlat(),
    usePlats(),
])
const { errorMessage, loading, send } = useRequest()

const servings = useServings(plat)
const isPlanning = ref(false)

const ingredients = computed(() =>
    (plat.value?.ingredients ?? []).map((item) => ({
        ...item,
        quantity: scaleQuantity(
            item.quantity,
            plat.value!.servings,
            servings.value
        ),
    }))
)

const toggleFavorite = () =>
    send(async () => {
        await api(`plats/${plat.value!.id}/favori`, {
            method: 'PUT',
            body: { favorite: !plat.value!.favorite },
        })
        await refresh()
    })
</script>

<style scoped>
.hero {
    position: relative;

    .photo {
        width: 100%;
        height: min(300px, 45dvh);
    }

    &.short .photo {
        height: calc(180px + env(safe-area-inset-top));
        padding-top: env(safe-area-inset-top);
    }
}

.buttons {
    position: absolute;
    top: calc(24px + env(safe-area-inset-top));
    right: var(--page-margin);
    left: var(--page-margin);
    display: flex;
    justify-content: space-between;

    /* Les boutons se détachent d'une photo claire */
    filter: drop-shadow(0 2px 4px rgb(31 26 20 / 15%));

    div {
        display: flex;
        gap: 8px;
    }
}

.content {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: 24px var(--page-margin) var(--bottom-margin);
}

.favorite {
    display: flex;
    border: none;
    border-radius: var(--radius-round);
    background-color: var(--color-card);
    padding: 12px;
    cursor: pointer;

    &[aria-pressed='true'] {
        color: var(--color-error);
    }
}

.title {
    display: flex;
    flex-direction: column;
    gap: 8px;
    overflow-wrap: anywhere;

    span {
        display: flex;
        align-items: center;
        gap: 8px;
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }
}

section,
.actions {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

ol {
    display: flex;
    flex-direction: column;
    gap: 16px;
    border-radius: var(--radius-card);
    background-color: var(--color-card);
    padding: 16px;
    list-style: none;

    li {
        display: flex;
        gap: 12px;
    }

    .number {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        border-radius: var(--radius-round);
        background-color: var(--color-amber-soft);
        width: 28px;
        height: 28px;
        font-size: var(--text-note);
        font-weight: 500;
    }

    p {
        min-width: 0;
        overflow-wrap: anywhere;
        white-space: pre-line;
    }
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
