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
            <template v-if="note && page">
                <p v-if="problem" class="problem" role="alert">
                    {{ problem }}
                </p>

                <div class="title">
                    <span v-if="page.icon" class="icon" aria-hidden="true">
                        {{ page.icon }}
                    </span>
                    <textarea
                        ref="titleField"
                        :value="title"
                        rows="1"
                        maxlength="200"
                        aria-label="Titre"
                        placeholder="Sans titre"
                        @input="changeTitle"
                        @keydown.enter.prevent="editor?.focus()"
                    ></textarea>
                    <p v-if="!hasChanged">{{ describeUpdate(page, today) }}</p>
                </div>

                <NotesEditor
                    ref="editor"
                    :content="incoming"
                    @change="change({ content: $event })"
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
                <NotesConflictDialog
                    :other="other"
                    :loading="resolving"
                    :error-message="conflictError"
                    @resolve="resolveConflict"
                />
            </template>
        </UiPage>
    </main>
</template>

<script setup lang="ts">
import { ChevronRight, Ellipsis } from '@lucide/vue'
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
    loaded,
    start,
    note,
    title,
    status,
    hasChanged,
    incoming,
    change,
    flush,
    stop,
    other,
    resolve,
    conflictError,
    resolving,
} = useNote(id)
const { create, errorMessage: creationError, loading: creating } = useNewNote()
const me = useMe()

const titleField = useTemplateRef('titleField')
const editor = useTemplateRef('editor')
const options = useTemplateRef('options')

const resizeTitle = () => {
    if (!titleField.value) return

    titleField.value.style.height = 'auto'
    titleField.value.style.height = `${titleField.value.scrollHeight}px`
}

onMounted(() => {
    resizeTitle()
    // Page toute neuve : on commence par son titre
    if (note.value && !title.value) titleField.value?.focus()
})
watch(title, resizeTitle, { flush: 'post' })

await Promise.all([list, loaded])
start()

const { data: pages, refresh, error: listError } = list
const error = computed(() => loaded.error.value ?? listError.value)

if (loaded.error.value?.statusCode === 404 || Number.isNaN(id)) {
    throw createError({ statusCode: 404, fatal: true })
}

const today = getToday()
const page = computed(() => pages.value.find((item) => item.id === id))
const subPages = computed(() => getSubPages(pages.value, id))

const headerTitle = computed(() => {
    if (!page.value) return 'Notes'
    if (['waiting', 'saving'].includes(status.value)) return 'Enregistrement…'
    if (status.value !== 'saved') return 'Non enregistré'

    return hasChanged.value ? 'Enregistré' : getSpaceName(page.value)
})
const problem = computed(
    () =>
        ({
            offline:
                "Pas de connexion : garde cette page ouverte, l'app réessaie toute seule.",
            removed:
                'Cette page a été supprimée. Copie ton texte si tu veux le garder.',
            refused: 'Cette page est trop longue pour être enregistrée.',
        })[status.value as string]
)

const changeTitle = (event: Event) => {
    const field = event.target as HTMLTextAreaElement
    change({ title: field.value.replace(/\n/g, ' ') })
}

const openOptions = async () => {
    await flush()
    options.value?.open()
}

const addSubPage = () =>
    create({ parentId: id, isPrivate: page.value!.isPrivate })

const resolveConflict = async (isMine: boolean) => {
    await resolve(isMine, me.value?.firstName ?? '')
    await refresh()
}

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
