<template>
    <UiDialog
        v-model:open="open"
        :title="items ? 'Il vous manque quoi ?' : 'Plats prévus'"
    >
        <template v-if="items">
            <p class="help">
                {{
                    items.length
                        ? 'Décoche ce que vous avez déjà à la maison.'
                        : "Ces plats n'ont pas encore d'ingrédients."
                }}
            </p>

            <UiList v-if="items.length">
                <UiCheckbox
                    v-for="item in items"
                    :key="`${item.name}-${item.unit}`"
                    v-model="item.isMissing"
                >
                    <span class="name" :class="{ soft: !item.isMissing }">
                        {{ item.name }}
                    </span>
                    <strong :class="{ soft: !item.isMissing }">
                        {{ formatQuantity(item.quantity, item.unit) }}
                    </strong>
                </UiCheckbox>
            </UiList>

            <UiButton v-if="items.length" :disabled="loading" @click="add">
                {{
                    missing.length
                        ? `Ajouter ${plural(missing.length, 'article')}`
                        : 'Tout est déjà là'
                }}
            </UiButton>
            <UiButton
                look="secondary"
                :disabled="loading"
                @click="items = null"
            >
                Retour aux plats
            </UiButton>
        </template>

        <template v-else-if="repas?.length">
            <p class="help">
                Choisis les repas pour lesquels il faut faire les courses.
            </p>

            <UiList>
                <UiCheckbox
                    v-for="item in repas"
                    :key="item.id"
                    v-model="item.isChosen"
                >
                    <span class="name">
                        <strong>{{ item.name }}</strong>
                        <br />
                        <span class="details">{{ describeRepas(item) }}</span>
                    </span>
                    <RecettesPhoto class="photo" :photo-id="item.photoId" />
                </UiCheckbox>
            </UiList>

            <UiButton
                :disabled="loading || !chosen.length"
                @click="showIngredients"
            >
                Voir les ingrédients
            </UiButton>
        </template>

        <template v-else-if="repas">
            <p class="help">Aucun repas prévu à partir d'aujourd'hui.</p>
            <UiButton href="/recettes/planning">Ouvrir le planning</UiButton>
        </template>

        <p v-else-if="!errorMessage" role="status">Chargement...</p>

        <span v-if="errorMessage" class="error" role="alert">
            {{ errorMessage }}
        </span>
    </UiDialog>
</template>

<script setup lang="ts">
import { describeRepas } from '~/utils/courses'
import type { RepasPrevu } from '~/utils/courses.type'
import { plural } from '~/utils/fitness'
import { formatQuantity } from '~/utils/recettes'
import type { PlatIngredient } from '~/utils/recettes.type'

const emit = defineEmits<{
    added: []
}>()

const open = defineModel<boolean>('open', { required: true })
const api = useApi(coursesURL)
const { errorMessage, loading, send } = useRequest()

const repas = ref<(RepasPrevu & { isChosen: boolean })[] | null>(null)
// Ingrédients des repas choisis, à la deuxième étape
const items = ref<(PlatIngredient & { isMissing: boolean })[] | null>(null)

const chosen = computed(() =>
    (repas.value ?? []).filter(({ isChosen }) => isChosen).map(({ id }) => id)
)
const missing = computed(() =>
    (items.value ?? []).filter(({ isMissing }) => isMissing)
)

watch(open, async (isOpen) => {
    if (!isOpen) return

    repas.value = null
    items.value = null

    await send(async () => {
        const list = await api<RepasPrevu[]>('repas')
        repas.value = list.map((item) => ({ ...item, isChosen: !item.added }))
    })
})

const showIngredients = () =>
    send(async () => {
        const list = await api<PlatIngredient[]>('plats', {
            query: { repas: chosen.value.join(',') },
        })
        items.value = list.map((item) => ({ ...item, isMissing: true }))
    })

const add = async () => {
    const isAdded = await send(() =>
        api('plats', {
            method: 'POST',
            body: {
                repas: chosen.value,
                articles: missing.value.map(({ name, quantity, unit }) => ({
                    name,
                    quantity,
                    unit,
                })),
            },
        })
    )

    if (!isAdded) return

    open.value = false
    emit('added')
}
</script>

<style scoped>
.help {
    color: var(--color-text-soft);
}

.name {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
}

strong {
    flex-shrink: 0;
    font-weight: 500;
}

.soft,
.details {
    color: var(--color-text-soft);
}

.details {
    font-size: var(--text-note);
}

.photo {
    border-radius: var(--radius-field);
    width: 44px;
    height: 44px;
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
