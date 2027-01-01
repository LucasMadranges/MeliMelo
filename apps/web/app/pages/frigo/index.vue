<template>
    <main>
        <UiHeader title="Frigo">
            <template #left>
                <UiLink href="/" aria-label="Accueil">
                    <House :size="20" />
                </UiLink>
            </template>
        </UiHeader>

        <UiPage :error="error">
            <div v-if="!stocks.length && !error" class="empty">
                <span class="icon"><Refrigerator :size="56" /></span>
                <h2>Rien dans le frigo</h2>
                <p>
                    Note ce que vous avez à la maison. Courses saura alors ce
                    qu'il ne faut pas racheter.
                </p>
                <UiButton @click="form?.open()">Ajouter un produit</UiButton>
                <UiButton look="secondary" @click="isScanning = true">
                    <ScanBarcode :size="20" />
                    Scanner un code-barres
                </UiButton>
            </div>

            <template v-else-if="!error">
                <div class="top">
                    <button type="button" class="add" @click="form?.open()">
                        <Plus :size="20" />
                        Ajouter un produit
                    </button>
                    <button
                        type="button"
                        class="scan"
                        aria-label="Scanner un code-barres"
                        @click="isScanning = true"
                    >
                        <ScanBarcode :size="24" />
                    </button>
                </div>

                <UiFilters
                    v-model="filter"
                    label="Choisir un endroit"
                    :options="filters"
                />

                <UiList v-if="groups.urgent.length" title="À manger vite">
                    <FrigoStockRow
                        v-for="stock in groups.urgent"
                        :key="stock.id"
                        :stock="stock"
                        urgent
                        @click="show(stock)"
                    />
                </UiList>

                <UiList
                    v-for="group in groups.places"
                    :key="group.place"
                    :title="group.label"
                >
                    <FrigoStockRow
                        v-for="stock in group.stocks"
                        :key="stock.id"
                        :stock="stock"
                        @click="show(stock)"
                    />
                </UiList>

                <p v-if="!groups.urgent.length && !groups.places.length">
                    Rien à cet endroit.
                </p>
            </template>
        </UiPage>

        <p v-if="message" class="toast" role="status">{{ message }}</p>

        <FrigoProductDialog
            v-model:open="isShown"
            :stock="selected"
            :known="known"
            :refresh="refreshAll"
            @edit="form?.open($event)"
            @bought="confirmBought"
        />
        <FrigoStockDialog ref="form" :form="itemForm" :known="known" />
        <FrigoScanDialog
            v-model:open="isScanning"
            :known="known"
            :stocks="stocks"
            @product="form?.openProduct($event)"
            @write="form?.open()"
            @bought="confirmBought"
        />
    </main>
</template>

<script setup lang="ts">
import { House, Plus, Refrigerator, ScanBarcode } from '@lucide/vue'
import { groupStocks, places } from '~/utils/frigo'
import type { Place, Stock } from '~/utils/frigo.type'
import { getToday } from '~/utils/month'

const MESSAGE_DELAY = 4000

const filters: { value: Place | 'tout'; label: string }[] = [
    { value: 'tout', label: 'Tout' },
    ...(Object.keys(places) as Place[]).map((value) => ({
        value,
        label: places[value],
    })),
]

const [
    { data: stocks, error, refresh },
    { data: known, refresh: refreshKnown },
] = await Promise.all([useStocks(), useKnownIngredients()])

const filter = ref<Place | 'tout'>('tout')
const groups = computed(() =>
    groupStocks(stocks.value, filter.value, getToday())
)

const form = useTemplateRef('form')
const refreshAll = () => Promise.all([refresh(), refreshKnown()])
const itemForm = useItemForm('', refreshAll, frigoURL)

const isScanning = ref(false)
const isShown = ref(false)
const selectedId = ref<number | null>(null)
const selected = computed(() =>
    stocks.value.find(({ id }) => id === selectedId.value)
)

const show = ({ id }: Stock) => {
    selectedId.value = id
    isShown.value = true
}

const message = ref('')
let messageTimer: ReturnType<typeof setTimeout> | undefined

const confirmBought = (name: string) => {
    clearTimeout(messageTimer)
    message.value = `« ${name} » est dans la liste de courses.`
    messageTimer = setTimeout(() => {
        message.value = ''
    }, MESSAGE_DELAY)
    void refreshKnown()
}

onBeforeUnmount(() => clearTimeout(messageTimer))
</script>

<style scoped>
main {
    min-height: 100dvh;
}

.top {
    display: flex;
    gap: 12px;

    button {
        display: flex;
        align-items: center;
        gap: 12px;

        background-color: var(--color-card);
        padding: 16px;
        height: 56px;
        cursor: pointer;
    }

    .add {
        flex: 1;
        border: 1px solid var(--color-border);
        border-radius: var(--radius-field);
        color: var(--color-text-soft);
        text-align: left;
    }

    .scan {
        border: none;
        border-radius: var(--radius-round);
    }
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
    background-color: var(--color-lagoon);
    padding: 16px;
    color: white;
}
</style>
