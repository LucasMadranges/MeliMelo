<template>
    <UiDialog v-model:open="open" title="Mettre Frigo à jour">
        <p class="help">Décoche ce que tu n'as pas utilisé.</p>

        <UiList>
            <UiCheckbox
                v-for="item in items"
                :key="`${item.name}-${item.used.unit}`"
                v-model="item.isUsed"
            >
                <span class="name">
                    {{ item.name }}
                    <span class="help details">{{ describeLeft(item) }}</span>
                </span>
                <strong>
                    −&nbsp;{{
                        formatQuantity(item.used.quantity, item.used.unit)
                    }}
                </strong>
            </UiCheckbox>
        </UiList>

        <span v-if="errorMessage" class="error" role="alert">
            {{ errorMessage }}
        </span>

        <UiButton :disabled="loading || !used.length" @click="take">
            Retirer de Frigo
        </UiButton>
        <UiButton look="secondary" :disabled="loading" @click="emit('done')">
            Ne rien changer
        </UiButton>
    </UiDialog>
</template>

<script setup lang="ts">
import type { Usage } from '~/utils/frigo.type'
import { formatQuantity } from '~/utils/recettes'

const props = defineProps<{
    usage: Usage[]
}>()

const emit = defineEmits<{
    done: []
}>()

const open = defineModel<boolean>('open', { required: true })
const api = useApi(frigoURL)
const { errorMessage, loading, send } = useRequest()

const items = ref<(Usage & { isUsed: boolean })[]>([])
const used = computed(() => items.value.filter(({ isUsed }) => isUsed))

watch(
    () => props.usage,
    (usage) => {
        items.value = usage.map((item) => ({ ...item, isUsed: true }))
    }
)

const describeLeft = ({ left }: Usage) =>
    left
        ? `Il restera ${formatQuantity(left.quantity, left.unit)}`
        : "Il n'en restera plus"

const take = async () => {
    const isTaken = await send(() =>
        api('utilise', {
            method: 'POST',
            body: {
                items: used.value.map(({ name, used }) => ({ name, ...used })),
            },
        })
    )

    if (isTaken) emit('done')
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

.details {
    display: block;
    font-size: var(--text-note);
}

strong {
    flex-shrink: 0;
    font-weight: 500;
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
