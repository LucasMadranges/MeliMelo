<template>
    <div class="plat-form">
        <form id="plat" @submit.prevent="save">
            <UiPhotoField
                v-model="fields.photoId"
                v-model:loading="photoLoading"
            >
                <UtensilsCrossed :size="32" />
            </UiPhotoField>

            <UiField label="Nom">
                <input v-model="fields.name" maxlength="60" required />
            </UiField>

            <UiChoices
                v-model="fields.category"
                label="Catégorie"
                :options="categoryOptions"
                fill
            />

            <UiField label="Pour combien de personnes">
                <input
                    v-model.number="fields.servings"
                    type="number"
                    inputmode="numeric"
                    min="1"
                    max="50"
                    required
                />
            </UiField>

            <div class="row">
                <UiField label="Préparation (min)">
                    <input
                        v-model="fields.prepMinutes"
                        type="number"
                        inputmode="numeric"
                        min="0"
                        max="2880"
                    />
                </UiField>
                <UiField label="Cuisson (min)">
                    <input
                        v-model="fields.cookMinutes"
                        type="number"
                        inputmode="numeric"
                        min="0"
                        max="2880"
                    />
                </UiField>
            </div>
        </form>

        <section>
            <h3>Ingrédients</h3>
            <RecettesIngredients
                v-if="ingredients.length"
                :ingredients="ingredients"
                editable
                @select="ingredientDialog?.open($event, ingredients[$event])"
            />
            <UiButton look="secondary" @click="ingredientDialog?.open(null)">
                Ajouter un ingrédient
            </UiButton>
        </section>

        <section>
            <h3>Étapes</h3>
            <UiSortableList
                v-if="etapes.length"
                v-slot="{ item, index }"
                :items="etapes"
                :get-label="(etape) => `« ${etape} »`"
                @move="moveEtape"
            >
                <button type="button" class="etape" @click="openEtape(index)">
                    {{ index + 1 }}. {{ item }}
                </button>
            </UiSortableList>
            <UiButton look="secondary" @click="openEtape()">
                Ajouter une étape
            </UiButton>
        </section>

        <span v-if="errorMessage" class="error" role="alert">
            {{ errorMessage }}
        </span>

        <!-- Hors du formulaire, car les panneaux ont le leur -->
        <UiButton type="submit" form="plat" :disabled="loading || photoLoading">
            Enregistrer
        </UiButton>

        <UiButton
            v-if="plat"
            :look="confirming ? 'danger' : 'danger-text'"
            :disabled="loading"
            @click="remove"
        >
            {{ confirming ? 'Confirmer la suppression' : 'Supprimer' }}
        </UiButton>

        <RecettesIngredientDialog
            ref="ingredientDialog"
            :form="ingredientForm"
            :names="names"
        />

        <UiFormDialog
            :title="
                etapeForm.id === null ? 'Ajouter une étape' : 'Modifier l’étape'
            "
            :form="etapeForm"
            @submit="saveEtape"
        >
            <UiField label="Étape">
                <textarea
                    v-model="etapeText"
                    rows="4"
                    maxlength="1000"
                    required
                ></textarea>
            </UiField>
        </UiFormDialog>
    </div>
</template>

<script setup lang="ts">
import { UtensilsCrossed } from '@lucide/vue'
import { categories } from '~/utils/recettes'
import type { Plat, PlatCategory } from '~/utils/recettes.type'

const props = defineProps<{
    // Vide pour un nouveau plat
    plat?: Plat
}>()

const emit = defineEmits<{
    saved: [id: number]
    removed: []
}>()

const categoryOptions = (Object.keys(categories) as PlatCategory[]).map(
    (value) => ({ value, label: categories[value] })
)

const api = useApi(recettesURL)
const { data: names } = await useIngredientNames()
const { errorMessage, loading, send } = useRequest()
const photoLoading = ref(false)
const confirming = ref(false)

const fields = reactive({
    photoId: props.plat?.photoId ?? null,
    name: props.plat?.name ?? '',
    category: props.plat?.category ?? ('plat' as PlatCategory),
    servings: props.plat?.servings ?? 2,
    prepMinutes: props.plat?.prepMinutes ?? ('' as number | ''),
    cookMinutes: props.plat?.cookMinutes ?? ('' as number | ''),
})
const ingredients = ref(props.plat?.ingredients ?? [])
const etapes = ref(props.plat?.etapes ?? [])

const ingredientDialog = useTemplateRef('ingredientDialog')
const ingredientForm = useListForm(ingredients)
const etapeForm = useListForm(etapes)
const etapeText = ref('')

const openEtape = (index: number | null = null) => {
    etapeText.value = index === null ? '' : etapes.value[index]!
    etapeForm.open(index)
}

const saveEtape = () => {
    const text = etapeText.value.trim()

    if (text) etapeForm.save(text)
    else etapeForm.errorMessage = "L'étape est vide"
}

const moveEtape = (from: number, to: number) => {
    const list = [...etapes.value]
    list.splice(to, 0, ...list.splice(from, 1))
    etapes.value = list
}

const save = async () => {
    let id = props.plat?.id

    const isSaved = await send(async () => {
        const saved = await api<{ id: number }>(id ? `plats/${id}` : 'plats', {
            method: id ? 'PUT' : 'POST',
            body: {
                ...fields,
                prepMinutes:
                    fields.prepMinutes === '' ? null : fields.prepMinutes,
                cookMinutes:
                    fields.cookMinutes === '' ? null : fields.cookMinutes,
                ingredients: ingredients.value,
                etapes: etapes.value,
            },
        })
        id = saved.id
    })

    if (isSaved) emit('saved', id!)
}

const remove = async () => {
    if (!confirming.value) {
        confirming.value = true
        return
    }

    confirming.value = false

    const isRemoved = await send(() =>
        api(`plats/${props.plat!.id}`, { method: 'DELETE' })
    )

    if (isRemoved) emit('removed')
}
</script>

<style scoped>
.plat-form,
form {
    display: flex;
    flex-direction: column;
    gap: 24px;
}

.row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
}

section {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.etape {
    flex: 1;
    border: none;
    background: none;
    padding: 12px 0;
    min-width: 0;
    min-height: 48px;
    text-align: left;
    overflow-wrap: anywhere;
    white-space: pre-line;
    cursor: pointer;
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
