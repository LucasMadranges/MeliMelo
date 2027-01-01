<template>
    <main>
        <template v-if="plat && cuisine">
            <template v-if="cuisine.index >= plat.etapes.length">
                <div class="center">
                    <RecettesPhoto
                        class="photo"
                        :photo-id="plat.photoId"
                        :icon-size="72"
                    />
                    <h1>Bon appétit !</h1>
                    <p>{{ plat.name }}, c'est prêt.</p>
                </div>

                <UiButton :disabled="loading" @click="finish">
                    Terminer
                </UiButton>
            </template>

            <template v-else>
                <div class="title">
                    <button type="button" aria-label="Quitter" @click="leave">
                        <X :size="20" />
                    </button>
                    <h1>{{ plat.name }}</h1>
                </div>

                <div class="progress">
                    <span>
                        Étape {{ cuisine.index + 1 }} sur
                        {{ plat.etapes.length }}
                    </span>
                    <div class="segments" aria-hidden="true">
                        <span
                            v-for="(_, index) in plat.etapes"
                            :key="index"
                            :class="{
                                done: index < cuisine.index,
                                current: index === cuisine.index,
                            }"
                        ></span>
                    </div>
                </div>

                <p class="etape" aria-live="polite">
                    {{ plat.etapes[cuisine.index] }}
                </p>

                <UiButton
                    v-if="ingredients.length"
                    look="secondary"
                    @click="isOpen = true"
                >
                    Voir les ingrédients
                </UiButton>

                <div class="actions">
                    <UiButton
                        look="secondary"
                        :disabled="cuisine.index === 0"
                        @click="goTo(cuisine.index - 1)"
                    >
                        Précédent
                    </UiButton>
                    <UiButton @click="goTo(cuisine.index + 1)">
                        {{
                            cuisine.index === plat.etapes.length - 1
                                ? 'Terminer'
                                : 'Suivant'
                        }}
                    </UiButton>
                </div>
            </template>

            <UiDialog
                v-model:open="isOpen"
                :title="`Pour ${plural(servings, 'personne')}`"
            >
                <RecettesIngredients :ingredients="ingredients" />
            </UiDialog>

            <RecettesUsageDialog
                v-model:open="isUpdating"
                :usage="usage"
                @done="leave"
            />
        </template>
    </main>
</template>

<script setup lang="ts">
import { X } from '@lucide/vue'
import { plural } from '~/utils/fitness'
import type { Usage } from '~/utils/frigo.type'
import { scaleQuantity } from '~/utils/recettes'

definePageMeta({ layout: false })

const { plat } = await usePlat()
const router = useRouter()

if (plat.value && !plat.value.etapes.length) {
    await navigateTo(`/recettes/plats/${plat.value.id}`, { replace: true })
}

useWakeLock()
const servings = useServings(plat)
const isOpen = ref(false)

// L'étape est gardée si la page est rechargée
const { effort: cuisine, forget } = useStoredEffort(
    `cuisine-${plat.value?.id}`,
    () => ({ startedAt: Date.now(), index: 0 })
)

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

const goTo = (index: number) => {
    cuisine.value = { ...cuisine.value!, index }
}

const api = useApi(frigoURL)
const { loading, send } = useRequest()
const usage = ref<Usage[]>([])
const isUpdating = ref(false)

// Propose de retirer de Frigo ce qui a été utilisé. Si Frigo ne répond pas, on
// quitte simplement la recette
const finish = async () => {
    await send(async () => {
        usage.value = await api<Usage[]>('utilise', {
            query: { plat: plat.value!.id, personnes: servings.value },
        })
    })

    if (usage.value.length) isUpdating.value = true
    else leave()
}

const leave = () => {
    forget()

    if (router.options.history.state.back) router.back()
    else navigateTo(`/recettes/plats/${plat.value!.id}`, { replace: true })
}
</script>

<style scoped>
main {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: calc(24px + env(safe-area-inset-top)) var(--page-margin)
        var(--bottom-margin);
    min-height: 100dvh;
}

.title {
    display: flex;
    align-items: center;
    gap: 12px;

    button {
        display: flex;
        border: none;
        border-radius: var(--radius-round);
        background-color: var(--color-card);
        padding: 12px;
        cursor: pointer;
    }

    h1 {
        flex: 1;
        /* Centré malgré le bouton de gauche */
        padding-right: 56px;
        font-size: var(--text-tertiary-header);
        font-weight: 600;
        text-align: center;
        overflow-wrap: anywhere;
    }
}

.progress {
    display: flex;
    flex-direction: column;
    gap: 12px;
    font-size: var(--text-note);
    font-weight: 500;
    text-align: center;
}

.segments {
    display: flex;
    gap: 4px;

    span {
        flex: 1;
        border-radius: var(--radius-round);
        background-color: var(--color-border);
        height: 6px;

        &.done {
            background-color: var(--color-lagoon);
        }

        &.current {
            background-color: var(--color-amber);
        }
    }
}

.etape {
    flex: 1;
    align-content: center;
    font-family: var(--font-montserrat);
    font-size: var(--text-primary-header);
    font-weight: 700;
    line-height: 1.3;
    letter-spacing: -0.02em;
    overflow-wrap: anywhere;
    white-space: pre-line;
}

.center {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    text-align: center;
    overflow-wrap: anywhere;

    .photo {
        border-radius: var(--radius-round);
        width: 200px;
        height: 200px;
    }
}

.actions {
    display: flex;
    gap: 12px;
}
</style>
