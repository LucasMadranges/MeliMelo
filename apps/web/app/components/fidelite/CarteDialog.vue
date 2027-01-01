<template>
    <UiFormDialog
        :title="form.id === null ? 'Ajouter une carte' : 'Modifier la carte'"
        :form="form"
        @submit="save"
    >
        <template v-if="isWritten">
            <UiField label="Numéro">
                <input
                    v-model="fields.code"
                    maxlength="3000"
                    autocomplete="off"
                    autocapitalize="off"
                    spellcheck="false"
                    required
                />
            </UiField>
            <UiField label="Type de code">
                <select v-model="fields.format">
                    <option
                        v-for="(label, format) in carteFormats"
                        :key="format"
                        :value="format"
                    >
                        {{ label }}
                    </option>
                </select>
            </UiField>
            <p class="help">
                Dans le doute, prends la carte en photo : le type est reconnu
                tout seul.
            </p>
        </template>

        <div v-else class="code">
            <FideliteCodeImage
                class="image"
                :code="fields.code"
                :format="fields.format"
            />
            <span class="text">
                <strong>{{ describeCode(fields.format) }}</strong>
                <span class="help">{{ formatCode(fields) }}</span>
            </span>
        </div>

        <UiButton
            v-if="form.id !== null"
            look="secondary"
            @click="isChoosing = true"
        >
            Remplacer le code
        </UiButton>

        <UiField label="Magasin">
            <input v-model="fields.name" maxlength="60" required />
        </UiField>

        <UiChoices
            v-model="fields.ownerId"
            label="À qui est la carte ?"
            :options="owners"
        />

        <FideliteColors v-model="fields.color" />

        <UiField label="Notes (facultatif)">
            <textarea v-model="fields.notes" rows="2" maxlength="1000" />
        </UiField>
    </UiFormDialog>

    <FideliteCodeDialog
        v-model:open="isChoosing"
        :title="form.isOpen ? 'Remplacer le code' : 'Ajouter une carte'"
        @code="setCode"
        @write="writeCode"
    />
</template>

<script setup lang="ts">
import { drawCode } from '~/utils/barcode'
import {
    carteFormats,
    cleanNumber,
    describeCode,
    formatCode,
} from '~/utils/fidelite'
import type {
    Carte,
    CarteCode,
    CarteColor,
    CarteFormat,
} from '~/utils/fidelite.type'

// Un choix vide serait refusé par le formulaire
const BOTH = 'les-deux'

const props = defineProps<{
    refresh: () => Promise<unknown>
}>()

const emit = defineEmits<{
    removed: []
}>()

const me = useMe()
const { data: comptes } = useComptesLies()
const { data: cartes } = useCartes()

const form = useItemForm(
    'fidelite',
    async () => {
        await props.refresh()

        if (
            form.id !== null &&
            !cartes.value.some(({ id }) => id === form.id)
        ) {
            emit('removed')
        }
    },
    '/api'
)

const isChoosing = ref(false)
const isWritten = ref(false)
const fields = reactive({
    code: '',
    format: 'EAN13' as CarteFormat,
    name: '',
    ownerId: BOTH,
    color: 'lagon' as CarteColor,
    notes: '',
})

const owners = computed(() => [
    ...comptes.value.map(({ id, firstName }) => ({
        value: id,
        label: firstName,
    })),
    { value: BOTH, label: 'Les deux' },
])

const open = (carte?: Carte) => {
    isWritten.value = false
    fields.code = carte?.code ?? ''
    fields.format = carte?.format ?? 'EAN13'
    fields.name = carte?.name ?? ''
    fields.ownerId = (carte ? carte.ownerId : me.value?.id) ?? BOTH
    fields.color = carte?.color ?? 'lagon'
    fields.notes = carte?.notes ?? ''

    // Une nouvelle carte commence par son code
    if (carte) form.open(carte.id)
    else isChoosing.value = true
}

const showForm = (isManual: boolean) => {
    isWritten.value = isManual
    form.errorMessage = ''
    if (!form.isOpen) form.open()
}

const setCode = (code: CarteCode) => {
    Object.assign(fields, code)
    showForm(false)
}

const writeCode = () => {
    // Nouvelle carte : le numéro d'un essai précédent ne doit pas rester
    if (!form.isOpen) fields.code = ''
    showForm(true)
}

const save = async () => {
    const code = isWritten.value
        ? cleanNumber(fields.code, fields.format)
        : fields.code

    if (isWritten.value && !(await drawCode({ ...fields, code }))) {
        form.errorMessage =
            'Ce numéro ne correspond pas à ce type de code, vérifie les deux.'
        return
    }

    await form.save({
        ...fields,
        code,
        ownerId: fields.ownerId === BOTH ? null : fields.ownerId,
    })
}

defineExpose({ open })
</script>

<style scoped>
.code {
    display: flex;
    align-items: center;
    gap: 16px;

    border-radius: var(--radius-card);
    background-color: white;
    padding: 16px;

    .image {
        flex-shrink: 0;
        width: 112px;
        height: 72px;
    }

    .text {
        display: flex;
        flex-direction: column;
        min-width: 0;
        overflow-wrap: anywhere;
    }

    strong {
        font-weight: 500;
    }

    .help {
        margin: 0;
    }
}

.help {
    margin-top: -8px;
    color: var(--color-text-soft);
    font-size: var(--text-note);
}
</style>
