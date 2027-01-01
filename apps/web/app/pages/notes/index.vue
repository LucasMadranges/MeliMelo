<template>
    <main>
        <UiHeader title="Notes">
            <template #left>
                <UiLink href="/" aria-label="Accueil">
                    <House :size="20" />
                </UiLink>
            </template>
        </UiHeader>

        <UiPage :error="error">
            <template v-if="!error">
                <UiFilters
                    v-if="!query"
                    v-model="espace"
                    label="Espace"
                    :options="espaces"
                    fill
                />

                <RecettesSearch
                    v-if="pages.length"
                    v-model="query"
                    label="Chercher dans les notes"
                />

                <template v-if="query">
                    <p v-if="hasFailed" class="error" role="alert">
                        La recherche n'a pas marché, réessaie plus tard.
                    </p>
                    <section v-else-if="results" aria-live="polite">
                        <h2>{{ resultsTitle }}</h2>
                        <UiCard v-if="results.length" class="rows">
                            <NotesRow
                                v-for="result in results"
                                :key="result.id"
                                :name="getTitle(result)"
                                :icon="result.icon"
                                :details="result.extract"
                                :href="`/notes/${result.id}`"
                            >
                                <component
                                    :is="result.isPrivate ? Lock : Users"
                                    :size="20"
                                    :aria-label="getSpaceName(result)"
                                />
                            </NotesRow>
                        </UiCard>
                    </section>
                </template>

                <template v-else-if="visiblePages.length">
                    <UiButton :disabled="loading" @click="add">
                        Nouvelle page
                    </UiButton>

                    <UiCard class="rows">
                        <NotesRow
                            v-for="{ page, level, hasSubPages } in visiblePages"
                            :key="page.id"
                            :name="getTitle(page)"
                            :icon="page.icon"
                            :level="level"
                            :details="
                                level ? null : describeUpdate(page, today)
                            "
                            :href="`/notes/${page.id}`"
                        >
                            <button
                                v-if="hasSubPages"
                                type="button"
                                class="toggle"
                                :aria-label="`Sous-pages de ${getTitle(page)}`"
                                :aria-expanded="openIds.includes(page.id)"
                                @click="toggle(page.id)"
                            >
                                <ChevronRight :size="20" />
                            </button>
                        </NotesRow>
                    </UiCard>
                </template>

                <div v-else class="empty">
                    <span class="icon"><FileText :size="56" /></span>
                    <h2>
                        {{
                            isPrivate
                                ? 'Aucune note pour toi'
                                : 'Aucune note à deux'
                        }}
                    </h2>
                    <p>
                        {{
                            isPrivate
                                ? 'Ce que tu écris ici reste privé. Les pages de « Nos notes » se voient à deux.'
                                : 'Ce que tu écris ici se voit et se modifie à deux. Pour toi seul, va dans « Mes notes ».'
                        }}
                    </p>
                    <UiButton :disabled="loading" @click="add">
                        Nouvelle page
                    </UiButton>
                </div>

                <p v-if="errorMessage" class="error" role="alert">
                    {{ errorMessage }}
                </p>
            </template>
        </UiPage>
    </main>
</template>

<script setup lang="ts">
import { ChevronRight, FileText, House, Lock, Users } from '@lucide/vue'
import { getToday } from '~/utils/month'
import {
    describeUpdate,
    getSpaceName,
    getTitle,
    getVisiblePages,
} from '~/utils/notes'
import type { Espace } from '~/utils/notes.type'

const espaces: { value: Espace; label: string }[] = [
    { value: 'prive', label: 'Mes notes' },
    { value: 'partage', label: 'Nos notes' },
]

const { data: pages, error } = await useNotes('liste')
const { create, errorMessage, loading } = useNewNote()
const { query, results, hasFailed } = useNoteSearch()

// Gardés en revenant d'une page
const espace = useState<Espace>('notes-espace', () => 'partage')
const openIds = useState<number[]>('notes-ouvertes', () => [])

const today = getToday()
const isPrivate = computed(() => espace.value === 'prive')
const visiblePages = computed(() =>
    getVisiblePages(pages.value, isPrivate.value, openIds.value)
)
const resultsTitle = computed(() => {
    const count = results.value?.length ?? 0

    if (!count) return 'Aucune page trouvée'

    return count === 1 ? '1 page trouvée' : `${count} pages trouvées`
})

const toggle = (id: number) => {
    openIds.value = openIds.value.includes(id)
        ? openIds.value.filter((openId) => openId !== id)
        : [...openIds.value, id]
}

const add = () => create({ parentId: null, isPrivate: isPrivate.value })
</script>

<style scoped>
.rows {
    gap: 0;
    padding: 4px 16px;
}

main {
    min-height: 100dvh;
}

section {
    display: flex;
    flex-direction: column;
    gap: 12px;

    h2 {
        font-size: var(--text-tertiary-header);
    }
}

.toggle {
    display: flex;
    border: none;
    background: none;
    padding: 12px;
    margin-right: -12px;
    color: var(--color-black);
    cursor: pointer;

    .lucide {
        transition: rotate 200ms ease-out;
    }

    &[aria-expanded='true'] .lucide {
        rotate: 90deg;
    }
}

.error {
    color: var(--color-error);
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
</style>
