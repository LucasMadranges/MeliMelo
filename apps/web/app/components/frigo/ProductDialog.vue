<template>
    <UiDialog
        v-model:open="open"
        :title="isEnding ? `Plus de « ${stock?.name} » ?` : (stock?.name ?? '')"
    >
        <template v-if="stock && isEnding">
            <p class="help">{{ stock.name }} sera retiré de Frigo.</p>

            <UiButton :disabled="loading" @click="end(true)">
                Retirer et ajouter aux courses
            </UiButton>
            <UiButton look="secondary" :disabled="loading" @click="end(false)">
                Retirer seulement
            </UiButton>
        </template>

        <template v-else-if="stock">
            <p class="help">{{ details }}</p>

            <div v-if="stock.quantity !== null" class="quantity">
                <strong aria-live="polite">
                    {{ formatQuantity(stock.quantity, stock.unit) }}
                </strong>
                <button
                    type="button"
                    aria-label="Moins"
                    :disabled="loading || stock.quantity <= step"
                    @click="change(-step)"
                >
                    <Minus :size="20" />
                </button>
                <button
                    type="button"
                    aria-label="Plus"
                    :disabled="loading"
                    @click="change(step)"
                >
                    <Plus :size="20" />
                </button>
            </div>

            <UiButton :disabled="loading" @click="isEnding = true">
                Il n'y en a plus
            </UiButton>
            <UiButton look="secondary" :disabled="loading" @click="buy">
                Ajouter aux courses
            </UiButton>
            <UiButton look="secondary" :disabled="loading" @click="edit">
                Modifier
            </UiButton>
        </template>

        <p v-if="errorMessage" class="error" role="alert">
            {{ errorMessage }}
        </p>
    </UiDialog>
</template>

<script setup lang="ts">
import { Minus, Plus } from '@lucide/vue'
import { findRayon } from '~/utils/courses'
import type { KnownIngredient } from '~/utils/courses.type'
import { describeExpiry, getStep, places } from '~/utils/frigo'
import type { Stock } from '~/utils/frigo.type'
import { getToday } from '~/utils/month'
import { formatQuantity } from '~/utils/recettes'

const props = defineProps<{
    stock: Stock | undefined
    known: KnownIngredient[]
    refresh: () => Promise<unknown>
}>()

const emit = defineEmits<{
    edit: [stock: Stock]
    bought: [name: string]
}>()

const open = defineModel<boolean>('open', { required: true })
const api = useApi('/api')
const { errorMessage, loading, send } = useRequest()
const isEnding = ref(false)

const step = computed(() => getStep(props.stock?.unit ?? 'piece'))
const details = computed(() =>
    props.stock
        ? [
              places[props.stock.place],
              describeExpiry(props.stock.expiresOn, getToday()),
          ]
              .filter(Boolean)
              .join(' · ')
        : ''
)

watch(open, () => {
    isEnding.value = false
    errorMessage.value = ''
})

const change = (amount: number) =>
    send(async () => {
        const { id, ...stock } = props.stock!

        await api(`frigo/${id}`, {
            method: 'PUT',
            body: {
                ...stock,
                quantity: Math.round((stock.quantity! + amount) * 100) / 100,
            },
        })
        await props.refresh()
    })

const addToCourses = (name: string) =>
    api('courses', {
        method: 'POST',
        body: {
            name,
            quantity: null,
            unit: 'piece',
            rayon: findRayon(props.known, name),
        },
    })

const buy = async () => {
    const { name } = props.stock!

    if (!(await send(() => addToCourses(name)))) return

    open.value = false
    emit('bought', name)
}

const end = async (isBought: boolean) => {
    const { id, name } = props.stock!
    const isEnded = await send(async () => {
        if (isBought) await addToCourses(name)
        await api(`frigo/${id}`, { method: 'DELETE' })
        open.value = false
        await props.refresh()
    })

    if (isEnded && isBought) emit('bought', name)
}

const edit = () => {
    const stock = props.stock!
    open.value = false
    emit('edit', stock)
}
</script>

<style scoped>
.help {
    color: var(--color-text-soft);
}

.quantity {
    display: flex;
    align-items: center;
    gap: 12px;

    border-radius: var(--radius-card);
    background-color: var(--color-card);
    padding: 8px 8px 8px 16px;

    strong {
        flex: 1;
        font-weight: 500;
    }

    button {
        display: flex;
        border: none;
        border-radius: var(--radius-round);
        background-color: var(--color-soft);
        padding: 12px;
        cursor: pointer;

        &:disabled {
            opacity: 0.4;
            cursor: default;
        }
    }
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
