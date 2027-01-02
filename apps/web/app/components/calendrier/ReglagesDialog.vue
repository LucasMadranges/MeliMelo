<template>
    <UiDialog v-model:open="isOpen" title="Calendriers affichés">
        <p v-if="!reglages">
            {{
                error
                    ? 'Impossible de charger les réglages, réessaie plus tard.'
                    : 'Chargement…'
            }}
        </p>

        <form v-else @submit.prevent="save">
            <p v-if="reglages.icloud === 'indisponible'">
                iCloud ne répond pas : la liste peut être incomplète.
            </p>

            <section v-if="reglages.calendriers.length">
                <h3>iCloud</h3>
                <div
                    v-for="calendrier in reglages.calendriers"
                    :key="calendrier.id"
                    class="calendrier"
                >
                    <input
                        v-model="shown"
                        type="checkbox"
                        :value="calendrier.id"
                        :aria-label="`Afficher ${calendrier.name}`"
                    />
                    <button
                        type="button"
                        @click="emit('openPartage', calendrier)"
                    >
                        <span class="text">
                            {{ calendrier.name }}
                            <small>
                                <component
                                    :is="calendrier.isShared ? Users : Lock"
                                    :size="14"
                                    aria-hidden="true"
                                />
                                {{
                                    calendrier.isShared
                                        ? 'Partagé'
                                        : 'Visible par toi seulement'
                                }}
                            </small>
                        </span>
                        <span
                            class="dot"
                            :style="{ backgroundColor: calendrier.color }"
                        ></span>
                        <ChevronRight :size="18" aria-hidden="true" />
                    </button>
                </div>
            </section>

            <UiButton
                v-if="isLinked"
                look="secondary"
                @click="emit('openNouveau')"
            >
                Nouveau calendrier
            </UiButton>
            <UiButton v-else look="secondary" @click="emit('openIcloud')">
                {{
                    reglages.appleId ? 'Reconnecter iCloud' : 'Connecter iCloud'
                }}
            </UiButton>

            <section>
                <h3>Méli Mélo</h3>
                <UiCheckbox v-model="autres.anniversaires">
                    Anniversaires
                </UiCheckbox>
                <UiCheckbox v-model="autres.chats">
                    Rendez-vous des chats
                </UiCheckbox>
                <UiCheckbox v-model="autres.repas">Repas prévus</UiCheckbox>
            </section>

            <p v-if="errorMessage" class="error" role="alert">
                {{ errorMessage }}
            </p>

            <div class="actions">
                <UiButton type="submit" :disabled="loading">
                    Enregistrer
                </UiButton>
                <UiButton
                    v-if="reglages.appleId"
                    :look="confirming ? 'danger' : 'danger-text'"
                    :disabled="loading"
                    @click="unlink"
                >
                    {{
                        confirming
                            ? 'Confirmer la déconnexion'
                            : 'Déconnecter iCloud'
                    }}
                </UiButton>
            </div>
        </form>
    </UiDialog>
</template>

<script setup lang="ts">
import { ChevronRight, Lock, Users } from '@lucide/vue'
import type { Calendrier, Reglages } from '~/utils/calendrier.type'

const props = defineProps<{
    reglages: Reglages | undefined
    error: unknown
    refresh: () => Promise<unknown>
}>()

const emit = defineEmits<{
    saved: []
    openPartage: [calendrier: Calendrier]
    openNouveau: []
    openIcloud: []
}>()

const api = useApi(calendrierURL)
const { errorMessage, loading, send } = useRequest()
const isOpen = ref(false)
const confirming = ref(false)
const shown = ref<number[]>([])
const autres = reactive({ anniversaires: true, chats: true, repas: false })

const isLinked = computed(
    () => props.reglages?.appleId != null && props.reglages.icloud !== 'refuse'
)

watch(
    () => props.reglages,
    (reglages, old) => {
        if (!reglages) return

        // Une relecture garde les choix pas encore enregistrés
        const known = new Map(old?.calendriers.map(({ id }) => [id, true]))
        shown.value = reglages.calendriers
            .filter(({ id, isShown }) =>
                known.has(id) ? shown.value.includes(id) : isShown
            )
            .map(({ id }) => id)
        if (!old) Object.assign(autres, reglages.autres)
    }
)

const open = () => {
    confirming.value = false
    errorMessage.value = ''
    isOpen.value = true

    return props.refresh()
}

const finish = () => {
    isOpen.value = false
    emit('saved')
}

const save = async () => {
    const isSaved = await send(() =>
        api('reglages', {
            method: 'PUT',
            body: { shown: shown.value, ...autres },
        })
    )
    if (isSaved) finish()
}

const unlink = async () => {
    if (!confirming.value) {
        confirming.value = true
        return
    }

    if (await send(() => api('icloud', { method: 'DELETE' }))) finish()
    confirming.value = false
}

defineExpose({ open })
</script>

<style scoped>
form {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

section {
    border-radius: var(--radius-card);
    background-color: var(--color-card);
    padding: 12px 16px 4px;
}

h3 {
    color: var(--color-text-soft);
    font-family: inherit;
    font-size: var(--text-note);
    font-weight: 500;
}

.calendrier {
    display: flex;
    align-items: center;
    gap: 12px;

    input {
        appearance: none;
        flex-shrink: 0;
        border: 1.75px solid var(--color-text-soft);
        border-radius: var(--radius-round);
        width: 28px;
        height: 28px;
        cursor: pointer;

        /* Icône Check de Lucide */
        &:checked {
            border-color: var(--color-lagoon);
            background: var(--color-lagoon)
                url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'/%3E%3C/svg%3E")
                no-repeat center;
        }
    }

    button {
        flex: 1;
        display: flex;
        align-items: center;
        gap: 12px;

        border: none;
        background: none;
        padding: 8px 0;
        min-width: 0;
        line-height: inherit;
        text-align: left;
        cursor: pointer;
    }

    .text {
        flex: 1;
        min-width: 0;
        overflow-wrap: anywhere;
    }

    small {
        display: flex;
        align-items: center;
        gap: 6px;
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }
}

.dot {
    flex-shrink: 0;
    border-radius: var(--radius-round);
    width: 12px;
    height: 12px;
}

.actions {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
