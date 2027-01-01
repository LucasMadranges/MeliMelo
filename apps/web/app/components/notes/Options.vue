<template>
    <UiDialog v-model:open="isOpen" :title="titles[step]">
        <template v-if="step === 'menu'">
            <div class="choices">
                <button type="button" @click="step = 'icon'">
                    <Smile :size="22" />
                    <span class="name">Changer l'icône</span>
                </button>
                <button type="button" @click="step = 'move'">
                    <FolderInput :size="22" />
                    <span>
                        <span class="name">Déplacer</span>
                        <span class="details">Dans une autre page</span>
                    </span>
                </button>
                <button
                    type="button"
                    :disabled="loading"
                    @click="move(null, !page.isPrivate)"
                >
                    <component :is="page.isPrivate ? Users : Lock" :size="22" />
                    <span>
                        <span class="name">
                            {{ page.isPrivate ? 'Partager' : 'Rendre privée' }}
                        </span>
                        <span class="details">{{ spaceDetails }}</span>
                    </span>
                </button>
            </div>

            <UiButton look="danger-text" @click="step = 'remove'">
                Supprimer
            </UiButton>
        </template>

        <form v-else-if="step === 'icon'" @submit.prevent="setIcon(emoji)">
            <UiField label="Un émoji de ton clavier">
                <input :value="emoji" autocomplete="off" @input="typeEmoji" />
            </UiField>

            <div class="emojis" role="group" aria-label="Suggestions">
                <button
                    v-for="suggestion in suggestions"
                    :key="suggestion"
                    type="button"
                    :aria-pressed="emoji === suggestion"
                    @click="emoji = suggestion"
                >
                    {{ suggestion }}
                </button>
            </div>

            <UiButton type="submit" :disabled="loading || !emoji">
                Enregistrer
            </UiButton>
            <UiButton
                look="secondary"
                :disabled="loading"
                @click="setIcon(null)"
            >
                Sans icône
            </UiButton>
        </form>

        <template v-else-if="step === 'move'">
            <p class="details">Ses sous-pages la suivent.</p>
            <UiCard class="rows">
                <NotesRow
                    v-if="page.parentId !== null"
                    :name="`Tout en haut de « ${getSpaceName(page)} »`"
                    @click="move(null, page.isPrivate)"
                />
                <NotesRow
                    v-for="{ page: target, level } in destinations"
                    :key="target.id"
                    :name="getTitle(target)"
                    :icon="target.icon"
                    :level="level"
                    @click="move(target.id, page.isPrivate)"
                />
                <p
                    v-if="!destinations.length && page.parentId === null"
                    class="details"
                >
                    Il n'y a pas encore d'autre page dans «
                    {{ getSpaceName(page) }} ».
                </p>
            </UiCard>
        </template>

        <template v-else>
            <p>{{ removeDetails }}</p>
            <UiButton look="danger" :disabled="loading" @click="remove">
                {{ count === 1 ? 'Supprimer' : `Supprimer les ${count} pages` }}
            </UiButton>
            <UiButton look="secondary" @click="isOpen = false">
                Annuler
            </UiButton>
        </template>

        <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>
    </UiDialog>
</template>

<script setup lang="ts">
import { FolderInput, Lock, Smile, Users } from '@lucide/vue'
import {
    getDestinations,
    getSpaceName,
    getTitle,
    getTree,
    lastEmoji,
} from '~/utils/notes'
import type { NotePage } from '~/utils/notes.type'

const props = defineProps<{
    page: NotePage
    pages: NotePage[]
    title: string
    refresh: () => Promise<unknown>
}>()

const emit = defineEmits<{
    removed: []
}>()

const suggestions = ['🏖️', '🧳', '💡', '🏠', '🛠️', '🎁', '🍿', '📚', '🌱', '❤️']

const api = useApi('/api/notes')
const { errorMessage, loading, send } = useRequest()
const isOpen = ref(false)
const step = ref<'menu' | 'icon' | 'move' | 'remove'>('menu')
const emoji = ref('')

const count = computed(() => getTree(props.pages, props.page.id).length)
const destinations = computed(() => getDestinations(props.pages, props.page))
const titles = computed(() => ({
    menu: getTitle(props),
    icon: "Changer l'icône",
    move: 'Déplacer la page',
    remove: 'Supprimer la page ?',
}))

const subPages = computed(() => {
    const total = count.value - 1

    if (!total) return ''

    return total === 1 ? 'sa sous-page' : `ses ${total} sous-pages`
})
const spaceDetails = computed(() => {
    const space = props.page.isPrivate ? 'Nos notes' : 'Mes notes'

    return `Passe dans « ${space} »${subPages.value && `, avec ${subPages.value}`}`
})
const removeDetails = computed(() => {
    const verb = subPages.value ? 'seront effacées' : 'sera effacée'
    const both = props.page.isPrivate ? '' : ' pour vous deux'

    return `« ${getTitle(props)} »${subPages.value && ` et ${subPages.value}`} ${verb}${both}. C'est définitif.`
})

const open = () => {
    step.value = 'menu'
    emoji.value = props.page.icon ?? ''
    errorMessage.value = ''
    isOpen.value = true
}

const typeEmoji = (event: Event) => {
    const input = event.target as HTMLInputElement
    emoji.value = lastEmoji(input.value)
    input.value = emoji.value
}

const change = async (path: string, body: object) => {
    const isSaved = await send(async () => {
        await api(`${props.page.id}/${path}`, { method: 'PUT', body })
        await props.refresh()
    })

    if (isSaved) isOpen.value = false
}

const setIcon = (icon: string | null) => change('icone', { icon })
const move = (parentId: number | null, isPrivate: boolean) =>
    change('place', { parentId, isPrivate })

const remove = () =>
    send(async () => {
        await api(`${props.page.id}`, { method: 'DELETE' })
        isOpen.value = false
        emit('removed')
    })

defineExpose({ open })
</script>

<style scoped>
.rows {
    gap: 0;
    padding: 4px 16px;
}

.choices {
    display: flex;
    flex-direction: column;
    gap: 12px;

    button {
        display: flex;
        align-items: center;
        gap: 16px;

        border: none;
        border-radius: var(--radius-card);
        background-color: var(--color-card);
        padding: 14px 16px;
        min-height: 56px;
        text-align: left;
        cursor: pointer;
    }
}

.name {
    display: block;
    font-weight: 500;
}

.details {
    color: var(--color-text-soft);
    font-size: var(--text-note);
}

form {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.emojis {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 8px;

    button {
        border: 2px solid transparent;
        border-radius: var(--radius-field);
        background-color: var(--color-card);
        height: 56px;
        font-size: 26px;
        cursor: pointer;

        &[aria-pressed='true'] {
            border-color: var(--color-black);
        }
    }
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
