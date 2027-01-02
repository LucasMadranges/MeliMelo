<template>
    <main>
        <UiHeader title="Pharmacie">
            <template #left>
                <UiButtonBack fallback="/pharmacie" />
            </template>
        </UiHeader>

        <UiPage :error="error">
            <template v-if="medicament">
                <div class="medicament">
                    <span class="photo">
                        <img
                            v-if="medicament.photoId"
                            :src="getPhotoUrl(medicament.photoId)"
                            alt=""
                        />
                        <Pill v-else :size="40" />
                    </span>
                    <h1>{{ medicament.name }}</h1>
                    <p v-if="stock">{{ stock }}</p>
                    <ul v-if="medicament.usages.length">
                        <li v-for="usage in medicament.usages" :key="usage">
                            {{ usages[usage] }}
                        </li>
                    </ul>
                </div>

                <section>
                    <h2>Boîtes</h2>
                    <PharmacieBoiteRow
                        v-for="boite in medicament.boites"
                        :key="boite.id"
                        :boite="boite"
                        :unit="medicament.unit"
                        :loading="loading"
                        @change="change(boite, $event)"
                        @edit="boiteDialog?.open(boite)"
                    />
                    <p v-if="errorMessage" class="error" role="alert">
                        {{ errorMessage }}
                    </p>
                    <UiButton look="secondary" @click="boiteDialog?.open()">
                        Ajouter une boîte
                    </UiButton>
                </section>

                <section v-if="medicament.threshold || canOrder">
                    <h2>À reprendre</h2>
                    <UiCard v-if="medicament.threshold">
                        <span class="threshold">
                            <strong>Ajouter aux courses</strong>
                            <span>
                                Quand il en reste {{ medicament.threshold }} ou
                                moins
                            </span>
                        </span>
                    </UiCard>
                    <UiButton
                        v-if="canOrder"
                        look="secondary"
                        :disabled="loading"
                        @click="order"
                    >
                        Ajouter aux courses
                    </UiButton>
                </section>

                <section v-if="medicament.notes">
                    <h2>Notes</h2>
                    <p class="notes">{{ medicament.notes }}</p>
                </section>

                <UiButton
                    v-if="medicament.boites.length"
                    look="secondary"
                    @click="isEnding = true"
                >
                    Il n'y en a plus
                </UiButton>
                <UiButton look="secondary" @click="dialog?.open(medicament)">
                    Modifier la fiche
                </UiButton>

                <PharmacieBoiteDialog
                    ref="boiteDialog"
                    :medicament="medicament"
                    :refresh="refresh"
                />
                <PharmacieEndDialog
                    v-model:open="isEnding"
                    :medicament="medicament"
                    :refresh="refresh"
                    @removed="leave"
                />
            </template>
        </UiPage>

        <PharmacieMedicamentDialog ref="dialog" :form="form" />
    </main>
</template>

<script setup lang="ts">
import { Pill } from '@lucide/vue'
import { describeStock, usages } from '~/utils/pharmacie'
import type { Boite } from '~/utils/pharmacie.type'

const api = useApi(pharmacieURL)
const { errorMessage, loading, send } = useRequest()
const { medicament, error, refresh } = await useMedicament()

const dialog = useTemplateRef('dialog')
const boiteDialog = useTemplateRef('boiteDialog')
const isEnding = ref(false)

const stock = computed(() =>
    medicament.value ? describeStock(medicament.value) : ''
)
const canOrder = computed(
    () => medicament.value?.isLow && !medicament.value.isOrdered
)

const leave = () => navigateTo('/pharmacie', { replace: true })

const form = useItemForm(
    '',
    async () => {
        await refresh()
        if (!error.value && !medicament.value) await leave()
    },
    pharmacieURL
)

const change = async ({ id, expiresOn }: Boite, quantity: number) => {
    // Le dernier de la dernière boîte : en reprendre, ou retirer la fiche ?
    if (!quantity && medicament.value!.boites.length === 1) {
        isEnding.value = true
        return
    }

    await send(async () => {
        await (quantity
            ? api(`boites/${id}`, {
                  method: 'PUT',
                  body: { quantity, expiresOn },
              })
            : api(`boites/${id}`, { method: 'DELETE' }))
        await refresh()
    })
}

const order = () =>
    send(async () => {
        await api(`${medicament.value!.id}/courses`, { method: 'POST' })
        await refresh()
    })
</script>

<style scoped>
main {
    min-height: 100dvh;
}

.medicament {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    text-align: center;
    overflow-wrap: anywhere;

    .photo {
        display: flex;
        align-items: center;
        justify-content: center;

        border-radius: var(--radius-card);
        background-color: var(--color-soft);
        width: 96px;
        height: 96px;
        overflow: hidden;

        img {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }
    }

    p {
        color: var(--color-text-soft);
    }

    ul {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 8px;
        padding: 0;
        list-style: none;
    }

    li {
        border-radius: var(--radius-round);
        background-color: var(--color-soft);
        padding: 6px 12px;
        font-size: var(--text-note);
        font-weight: 500;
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

.threshold {
    display: flex;
    flex-direction: column;

    strong {
        font-weight: 500;
    }

    span {
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }
}

.notes {
    border-radius: var(--radius-card);
    background-color: var(--color-card);
    padding: 16px;
    overflow-wrap: anywhere;
    white-space: pre-line;
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
