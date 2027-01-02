<template>
    <main>
        <UiHeader :title="headerTitle" class="header">
            <template #left>
                <UiButtonBack
                    :fallback="
                        page?.parentId ? `/notes/${page.parentId}` : '/notes'
                    "
                />
            </template>
            <template #right>
                <button
                    type="button"
                    class="options"
                    aria-label="Options de la page"
                    @click="openOptions"
                >
                    <Ellipsis :size="20" />
                </button>
            </template>
        </UiHeader>

        <UiPage :error="error">
            <template v-if="page">
                <p v-if="status === 'offline'" class="offline" role="status">
                    Pas de connexion. Continue d'écrire et garde la page
                    ouverte&nbsp;: tout partira au retour du réseau.
                </p>
                <p v-if="status === 'refused'" class="problem" role="alert">
                    Cette page a été supprimée ou n'est plus partagée avec toi.
                    Copie ton texte si tu veux le garder.
                </p>

                <div class="title">
                    <span v-if="page.icon" class="icon" aria-hidden="true">
                        {{ page.icon }}
                    </span>
                    <textarea
                        ref="titleField"
                        :value="title"
                        :readonly="!isReady"
                        rows="1"
                        maxlength="200"
                        aria-label="Titre"
                        placeholder="Sans titre"
                        @input="typeTitle"
                        @keydown.enter.prevent="editor?.focus()"
                    ></textarea>
                    <NotesPeople v-if="people.length" :people="people" />
                    <p v-else-if="!hasChanged">
                        {{ describeUpdate(page, today) }}
                    </p>
                </div>

                <!-- key : change d'extensions en devenant privée ou partagée -->
                <NotesEditor
                    v-if="isReady && provider"
                    ref="editor"
                    :key="`${page.isPrivate}`"
                    :provider="provider"
                    :is-private="page.isPrivate"
                    @sub-page="addSubPage"
                />

                <section>
                    <h2 v-if="subPages.length">Sous-pages</h2>
                    <UiCard v-if="subPages.length" class="rows">
                        <NotesRow
                            v-for="subPage in subPages"
                            :key="subPage.id"
                            :name="getTitle(subPage)"
                            :icon="subPage.icon"
                            :href="`/notes/${subPage.id}`"
                        >
                            <ChevronRight :size="20" />
                        </NotesRow>
                    </UiCard>
                    <UiButton
                        look="secondary"
                        :disabled="creating"
                        @click="addSubPage"
                    >
                        Ajouter une sous-page
                    </UiButton>
                    <p v-if="creationError" class="problem" role="alert">
                        {{ creationError }}
                    </p>
                </section>

                <NotesOptions
                    ref="options"
                    :page="page"
                    :pages="pages"
                    :title="title"
                    :refresh="refresh"
                    @removed="quit"
                />
            </template>
        </UiPage>
    </main>
</template>

<script setup lang="ts">
import { ChevronRight, Ellipsis } from '@lucide/vue'
import { moveCaret } from '~/utils/direct'
import { getToday } from '~/utils/month'
import {
    describeUpdate,
    getSpaceName,
    getSubPages,
    getTitle,
} from '~/utils/notes'

const id = Number(useRoute().params.pageId)
const list = useNotes(`page-${id}`)
const {
    provider,
    title,
    status,
    isReady,
    hasChanged,
    people,
    changeTitle,
    save,
    stop,
} = useNote(id, () => page.value?.title ?? '')
const { create, errorMessage: creationError, loading: creating } = useNewNote()

const titleField = useTemplateRef('titleField')
const editor = useTemplateRef('editor')
const options = useTemplateRef('options')

const resizeTitle = () => {
    if (!titleField.value) return

    titleField.value.style.height = 'auto'
    titleField.value.style.height = `${titleField.value.scrollHeight}px`
}

onMounted(resizeTitle)

await list

const { data: pages, refresh, error } = list
const today = getToday()
const page = computed(() => pages.value.find((item) => item.id === id))

if (!error.value && !page.value) {
    throw createError({ statusCode: 404, fatal: true })
}

// Page toute neuve : on commence par son titre
watch(isReady, () => title.value || titleField.value?.focus(), {
    flush: 'post',
})
watch(title, async (text, before) => {
    const field = titleField.value
    // Modifié par l'autre pendant qu'on l'écrit
    const isMoved =
        field && field === document.activeElement && field.value !== text
    const caret = isMoved ? moveCaret(before, text, field.selectionStart) : 0

    await nextTick()
    resizeTitle()
    if (isMoved) field.setSelectionRange(caret, caret)
})

const subPages = computed(() => getSubPages(pages.value, id))

const headerTitle = computed(() => {
    if (!page.value) return 'Notes'
    if (status.value === 'offline') return 'Reconnexion…'
    if (status.value === 'refused') return 'Non enregistré'
    if (status.value === 'saving') return 'Enregistrement…'

    return hasChanged.value ? 'Enregistré' : getSpaceName(page.value)
})
const typeTitle = (event: Event) => {
    const field = event.target as HTMLTextAreaElement
    changeTitle(field.value.replace(/\n/g, ' '))
}

const openOptions = async () => {
    await save()
    options.value?.open()
}

const addSubPage = () =>
    create({ parentId: id, isPrivate: page.value!.isPrivate })

const quit = async () => {
    const parentId = page.value?.parentId
    stop()
    await navigateTo(parentId ? `/notes/${parentId}` : '/notes', {
        replace: true,
    })
}
</script>

<style scoped>
.rows {
    gap: 0;
    padding: 4px 16px;
}

main {
    min-height: 100dvh;
}

.options {
    display: flex;
    border: none;
    border-radius: var(--radius-round);
    background-color: var(--color-card);
    padding: 12px;
    cursor: pointer;
}

.offline {
    border-radius: var(--radius-card);
    background-color: var(--color-amber-soft);
    padding: 12px 16px;
    font-size: var(--text-note);
}

.problem {
    color: var(--color-error);
    font-size: var(--text-note);
}

.title {
    display: flex;
    flex-direction: column;
    gap: 8px;

    .icon {
        font-size: 48px;
        line-height: 1.1;
    }

    textarea {
        border: none;
        background: none;
        width: 100%;
        font-family: var(--font-montserrat);
        font-size: var(--text-primary-header);
        font-weight: 700;
        line-height: 1.3;
        letter-spacing: -0.02em;
        resize: none;
        overflow: hidden;
        outline: none;
    }

    p {
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }
}

section {
    display: flex;
    flex-direction: column;
    gap: 12px;

    h2 {
        font-size: var(--text-tertiary-header);
    }
}
</style>
