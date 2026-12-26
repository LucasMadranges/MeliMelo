<template>
    <main>
        <UiHeader title="Courses">
            <template #left>
                <UiLink href="/" aria-label="Accueil">
                    <House :size="20" />
                </UiLink>
            </template>
        </UiHeader>

        <UiPage :error="articles.length ? undefined : error">
            <p v-if="isOffline && articles.length" role="status">
                Connexion perdue : la liste n'est peut-être plus à jour.
            </p>

            <div v-if="!articles.length && !error" class="empty">
                <span class="icon"><ShoppingBasket :size="56" /></span>
                <h2>Rien à acheter</h2>
                <p>
                    Ajoute un article, ou remplis la liste avec les plats que
                    vous avez prévus.
                </p>
                <UiButton @click="dialog?.open()">Ajouter un article</UiButton>
                <UiButton look="secondary" @click="isPlanning = true">
                    Ajouter les plats prévus
                </UiButton>
            </div>

            <template v-else-if="articles.length">
                <button type="button" class="add" @click="dialog?.open()">
                    <Plus :size="20" />
                    Ajouter un article
                </button>

                <UiButton look="secondary" @click="isPlanning = true">
                    Ajouter les plats prévus
                </UiButton>

                <UiList
                    v-for="group in groups.rayons"
                    :key="group.rayon"
                    :title="group.label"
                >
                    <CoursesArticleRow
                        v-for="article in group.articles"
                        :key="article.id"
                        :article="article"
                        @check="check(article, $event)"
                        @edit="dialog?.open(article)"
                    />
                </UiList>

                <UiList v-if="groups.basket.length" title="Dans le panier">
                    <CoursesArticleRow
                        v-for="article in groups.basket"
                        :key="article.id"
                        :article="article"
                        @check="check(article, $event)"
                    />
                </UiList>

                <UiButton
                    v-if="groups.basket.length"
                    @click="isFinishing = true"
                >
                    Terminer les courses
                </UiButton>
            </template>
        </UiPage>

        <!-- Reste visible même en bas d'une longue liste -->
        <p v-if="checkError" class="toast" role="alert">{{ checkError }}</p>

        <CoursesArticleDialog ref="dialog" :form="form" :known="known" />
        <CoursesPlatsDialog v-model:open="isPlanning" @added="refreshAll" />

        <UiDialog v-model:open="isFinishing" title="Terminer les courses ?">
            <p>
                {{
                    describeEnd(
                        groups.basket.length,
                        articles.length - groups.basket.length
                    )
                }}
            </p>

            <span v-if="errorMessage" class="error" role="alert">
                {{ errorMessage }}
            </span>

            <UiButton :disabled="loading" @click="emptyBasket">
                Vider le panier
            </UiButton>
            <UiButton look="secondary" @click="isFinishing = false">
                Continuer les courses
            </UiButton>
        </UiDialog>
    </main>
</template>

<script setup lang="ts">
import { House, Plus, ShoppingBasket } from '@lucide/vue'
import { describeEnd, groupArticles } from '~/utils/courses'

const api = useApi(coursesURL)
const { loaded, articles, error, refresh, check, checkError, isOffline } =
    useArticles()
const [{ data: known, refresh: refreshKnown }] = await Promise.all([
    useKnownIngredients(),
    loaded,
])

const groups = computed(() => groupArticles(articles.value))
const dialog = useTemplateRef('dialog')
const isPlanning = ref(false)
const isFinishing = ref(false)

const refreshAll = () => Promise.all([refresh(), refreshKnown()])
const form = useItemForm('', refreshAll, coursesURL)

const { errorMessage, loading, send } = useRequest()

const emptyBasket = async () => {
    const isEmptied = await send(async () => {
        await api('panier', { method: 'DELETE' })
        await refreshAll()
    })

    if (isEmptied) isFinishing.value = false
}
</script>

<style scoped>
main {
    min-height: 100dvh;
}

.add {
    display: flex;
    align-items: center;
    gap: 12px;

    border: 1px solid var(--color-border);
    border-radius: var(--radius-field);
    background-color: var(--color-card);
    padding: 16px;
    min-height: 56px;
    color: var(--color-text-soft);
    text-align: left;
    cursor: pointer;
}

.empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    padding-top: 24px;
    text-align: center;

    .icon {
        display: flex;
        align-items: center;
        justify-content: center;

        border-radius: var(--radius-round);
        background-color: var(--color-soft);
        width: 112px;
        height: 112px;
    }

    p {
        color: var(--color-text-soft);
        max-width: 320px;
    }
}

.toast {
    position: fixed;
    right: var(--page-margin);
    bottom: var(--bottom-margin);
    left: var(--page-margin);

    border-radius: var(--radius-card);
    background-color: var(--color-error);
    padding: 16px;
    color: white;
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
