<template>
    <main>
        <UiHeader title="Pharmacie">
            <template #left>
                <UiLink href="/" aria-label="Accueil">
                    <House :size="20" />
                </UiLink>
            </template>
        </UiHeader>

        <UiPage :error="error">
            <div v-if="!error && !medicaments.length" class="empty">
                <span class="icon"><Pill :size="56" /></span>
                <h2>L'armoire est vide</h2>
                <p>
                    Note vos médicaments pour savoir ce qui périme et ce qu'il
                    faut reprendre.
                </p>
                <UiButton @click="dialog?.open()">
                    Ajouter un médicament
                </UiButton>
                <UiButton look="secondary" @click="isScanning = true">
                    <ScanBarcode :size="20" />
                    Scanner une boîte
                </UiButton>
            </div>

            <template v-else-if="!error">
                <div class="top">
                    <button type="button" class="add" @click="dialog?.open()">
                        <Plus :size="20" />
                        Ajouter un médicament
                    </button>
                    <button
                        type="button"
                        class="scan"
                        aria-label="Scanner une boîte"
                        @click="isScanning = true"
                    >
                        <ScanBarcode :size="24" />
                    </button>
                </div>

                <UiFilters
                    v-model="filter"
                    label="Choisir un usage"
                    :options="filters"
                />

                <UiList v-if="groups.urgent.length" title="Périmés ou bientôt">
                    <PharmacieMedicamentRow
                        v-for="medicament in groups.urgent"
                        :key="medicament.id"
                        :medicament="medicament"
                        urgent
                    />
                </UiList>
                <UiList v-if="groups.low.length" title="À reprendre">
                    <PharmacieMedicamentRow
                        v-for="medicament in groups.low"
                        :key="medicament.id"
                        :medicament="medicament"
                    />
                </UiList>
                <UiList v-if="groups.others.length" title="Dans l'armoire">
                    <PharmacieMedicamentRow
                        v-for="medicament in groups.others"
                        :key="medicament.id"
                        :medicament="medicament"
                    />
                </UiList>

                <p v-if="isEmpty">Rien pour cet usage.</p>
            </template>
        </UiPage>

        <p v-if="message" class="toast" role="status">{{ message }}</p>

        <PharmacieMedicamentDialog ref="dialog" :form="form" />
        <PharmacieScanDialog
            v-model:open="isScanning"
            :medicaments="medicaments"
            @boite="dialog?.openBoite($event)"
            @write="dialog?.open()"
            @stored="confirmStored"
        />
    </main>
</template>

<script setup lang="ts">
import { House, Pill, Plus, ScanBarcode } from '@lucide/vue'
import { getToday } from '~/utils/month'
import { groupMedicaments, usages } from '~/utils/pharmacie'
import type { Usage } from '~/utils/pharmacie.type'

const MESSAGE_DELAY = 4000

const filters: { value: Usage | 'tout'; label: string }[] = [
    { value: 'tout', label: 'Tout' },
    ...(Object.keys(usages) as Usage[]).map((value) => ({
        value,
        label: usages[value],
    })),
]

const { data: medicaments, error, refresh } = await useMedicaments()

const filter = ref<Usage | 'tout'>('tout')
const groups = computed(() =>
    groupMedicaments(medicaments.value, filter.value, getToday())
)
const isEmpty = computed(() =>
    Object.values(groups.value).every((group) => !group.length)
)

const dialog = useTemplateRef('dialog')
const isScanning = ref(false)
const form = useItemForm('', refresh, pharmacieURL)

const message = ref('')
let messageTimer: ReturnType<typeof setTimeout> | undefined

const confirmStored = (name: string) => {
    clearTimeout(messageTimer)
    message.value = `« ${name} » est dans l'armoire.`
    messageTimer = setTimeout(() => {
        message.value = ''
    }, MESSAGE_DELAY)
    void refresh()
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
