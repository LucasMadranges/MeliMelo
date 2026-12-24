<template>
    <AnimauxPage v-if="chat" :error="error">
        <p v-if="!produits.length && !error">
            Note ici ce que mange {{ chat.name }}, et ce qu'il vaut mieux
            éviter.
        </p>

        <template v-for="{ value, label } in statusOptions" :key="value">
            <UiList v-if="getProduits(value).length" :title="label">
                <AnimauxRow
                    v-for="produit in getProduits(value)"
                    :key="produit.id"
                    :icon="produitKinds[produit.kind].icon"
                    :photo-id="produit.photoId"
                    :name="produit.name"
                    :details="[produit.details]"
                    :info="produit.quantity"
                    @click="openForm(produit)"
                />
            </UiList>
        </template>

        <UiButton @click="openForm()">Ajouter un produit</UiButton>

        <UiFormDialog
            :title="form.id ? 'Modifier le produit' : 'Ajouter un produit'"
            :form="form"
            @submit="form.save(fields)"
        >
            <UiPhotoField
                v-model="fields.photoId"
                v-model:loading="form.loading"
            >
                <ImageIcon :size="32" />
            </UiPhotoField>

            <UiChoices
                v-model="fields.kind"
                label="Type"
                :options="kindOptions"
            />

            <UiField label="Nom">
                <input v-model="fields.name" maxlength="60" required />
            </UiField>

            <UiField label="Détail (facultatif)">
                <input v-model="fields.details" maxlength="60" />
            </UiField>

            <UiField label="Quantité (facultatif)">
                <input
                    v-model="fields.quantity"
                    maxlength="30"
                    placeholder="50 g / jour"
                />
            </UiField>

            <UiChoices
                v-model="fields.status"
                label="Statut"
                :options="statusOptions"
                fill
            />
        </UiFormDialog>
    </AnimauxPage>
</template>

<script setup lang="ts">
import { Cookie, Image as ImageIcon, Soup, Utensils } from '@lucide/vue'
import type { Produit, ProduitKind } from '~/utils/animaux.type'

const produitKinds = {
    croquettes: { label: 'Croquettes', icon: Utensils },
    patee: { label: 'Pâtée', icon: Soup },
    friandise: { label: 'Friandise', icon: Cookie },
}
const kindOptions = (Object.keys(produitKinds) as ProduitKind[]).map(
    (kind) => ({ value: kind, label: produitKinds[kind].label })
)
const statusOptions = [
    { value: 'actuel' as const, label: 'En ce moment' },
    { value: 'a-eviter' as const, label: 'À éviter' },
]

const [chat, { data: produits, error, refresh }] = await Promise.all([
    useChat(),
    useChatItems<Produit>('produits'),
])

const form = useChatItemForm('produits', refresh)
const fields = reactive({
    photoId: null as number | null,
    kind: null as ProduitKind | null,
    name: '',
    details: '',
    quantity: '',
    status: 'actuel' as Produit['status'],
})

const getProduits = (status: Produit['status']) =>
    produits.value.filter((produit) => produit.status === status)

const openForm = (produit?: Produit) => {
    fields.photoId = produit?.photoId ?? null
    fields.kind = produit?.kind ?? null
    fields.name = produit?.name ?? ''
    fields.details = produit?.details ?? ''
    fields.quantity = produit?.quantity ?? ''
    fields.status = produit?.status ?? 'actuel'
    form.open(produit?.id)
}
</script>
