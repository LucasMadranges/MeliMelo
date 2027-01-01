<template>
    <UiDialog v-model:open="open" :title="title">
        <template v-if="product && isUnknown">
            <form @submit.prevent="nameProduct">
                <p class="help">
                    Ce code-barres n'est pas connu. Écris son nom une fois,
                    l'app le retiendra.
                </p>
                <IngredientsNameField
                    v-model="product.name"
                    label="Produit"
                    :names="names"
                />
                <UiButton type="submit">Continuer</UiButton>
            </form>
        </template>

        <template v-else-if="product">
            <UiList>
                <div class="product">
                    <span class="text">
                        <strong>{{ product.name }}</strong>
                        <span v-if="owned" class="help">
                            Vous en avez déjà {{ owned }}
                        </span>
                    </span>
                    <strong>
                        {{ formatQuantity(product.quantity, product.unit) }}
                    </strong>
                </div>
            </UiList>

            <UiButton :disabled="loading" @click="choose">
                Ranger dans Frigo
            </UiButton>
            <UiButton look="secondary" :disabled="loading" @click="buy">
                Ajouter aux courses
            </UiButton>
            <UiButton look="secondary" :disabled="loading" @click="reset">
                Scanner un autre produit
            </UiButton>
        </template>

        <template v-else>
            <div class="scan">
                <ScanBarcode :size="56" />
                <p class="help">
                    Prends le code-barres en photo, bien à plat et de près.
                </p>
            </div>

            <UiButton :disabled="loading" @click="input?.click()">
                {{ loading ? 'Lecture du code...' : 'Prendre une photo' }}
            </UiButton>
            <UiButton look="secondary" :disabled="loading" @click="writeName">
                Écrire le nom
            </UiButton>
        </template>

        <p v-if="errorMessage" class="error" role="alert">
            {{ errorMessage }}
        </p>

        <input
            ref="input"
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            @change="scan"
        />
    </UiDialog>
</template>

<script setup lang="ts">
import { ScanBarcode } from '@lucide/vue'
import { readBarcode } from '~/utils/barcode'
import { findRayon } from '~/utils/courses'
import type { KnownIngredient } from '~/utils/courses.type'
import { describeOwned, findOwned } from '~/utils/frigo'
import type { ScannedProduct, Stock } from '~/utils/frigo.type'
import { formatQuantity } from '~/utils/recettes'

const props = defineProps<{
    known: KnownIngredient[]
    stocks?: Stock[]
    // Dans un formulaire : le produit trouvé le remplit tout de suite
    direct?: boolean
}>()

const emit = defineEmits<{
    product: [product: ScannedProduct]
    bought: [name: string]
    // « Écrire le nom », sans code-barres
    write: []
}>()

const open = defineModel<boolean>('open', { required: true })
const api = useApi('/api')
const { errorMessage, loading, send } = useRequest()

const input = useTemplateRef('input')
const product = ref<ScannedProduct | null>(null)
const isUnknown = ref(false)

const names = computed(() => props.known.map(({ name }) => name))
const owned = computed(() =>
    describeOwned(findOwned(props.stocks ?? [], product.value?.name ?? ''))
)
const title = computed(() => {
    if (!product.value) return 'Scanner un produit'

    return isUnknown.value ? 'Produit inconnu' : 'Produit trouvé'
})

const reset = () => {
    product.value = null
    isUnknown.value = false
    errorMessage.value = ''
}

watch(open, (isOpen) => {
    if (isOpen) reset()
})

const choose = () => {
    const chosen = product.value!
    open.value = false
    emit('product', chosen)
}

const writeName = () => {
    open.value = false
    emit('write')
}

const scan = async (event: Event) => {
    const target = event.target as HTMLInputElement
    const file = target.files?.[0]
    // Permet de choisir deux fois de suite le même fichier
    target.value = ''

    if (!file) return

    const isRead = await send(async () => {
        const code = await readBarcode(file).catch(() => null)

        if (!code) {
            throw {
                data: {
                    message:
                        'Aucun code-barres lisible. Rapproche-toi, avec plus de lumière.',
                },
            }
        }

        try {
            product.value = await api<ScannedProduct>(`frigo/codes/${code}`)
        } catch (error) {
            // Inconnu, ou Open Food Facts en panne : on écrit le nom
            const { statusCode } = error as { statusCode?: number }

            if (statusCode !== 404 && statusCode !== 503) throw error

            isUnknown.value = true
            product.value = { code, name: '', quantity: null, unit: 'piece' }
        }
    })

    // Fermé pendant la recherche : le produit n'est plus attendu
    if (isRead && open.value && props.direct && !isUnknown.value) choose()
}

const nameProduct = () => {
    product.value!.name = product.value!.name.trim()

    if (!product.value!.name) return
    if (props.direct) choose()
    else isUnknown.value = false
}

const buy = async () => {
    const { code, name, quantity, unit } = product.value!
    const isBought = await send(() =>
        api('courses', {
            method: 'POST',
            body: {
                code,
                name,
                quantity,
                unit,
                rayon: findRayon(props.known, name),
            },
        })
    )

    if (!isBought) return

    open.value = false
    emit('bought', name)
}
</script>

<style scoped>
form {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.help {
    color: var(--color-text-soft);
}

.scan {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;

    border-radius: var(--radius-card);
    background-color: var(--color-card);
    padding: 32px 24px;
    text-align: center;
}

.product {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 0;

    strong {
        font-weight: 500;
    }

    .text {
        flex: 1;
        display: flex;
        flex-direction: column;
        min-width: 0;
        overflow-wrap: anywhere;
    }

    .help {
        font-size: var(--text-note);
    }
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
