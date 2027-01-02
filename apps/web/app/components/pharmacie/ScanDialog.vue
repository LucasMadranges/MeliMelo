<template>
    <UiDialog v-model:open="open" :title="title">
        <form v-if="boite && !boite.name" @submit.prevent="nameBoite">
            <p class="help">
                {{ boite.expiresOn ? 'La date est lue, mais ce' : 'Ce' }}
                produit n'est pas dans la base publique. Écris son nom une fois,
                l'app le retiendra.
            </p>
            <UiField label="Nom">
                <input
                    v-model="name"
                    maxlength="60"
                    autocomplete="off"
                    required
                />
            </UiField>
            <UiButton type="submit">Continuer</UiButton>
        </form>

        <template v-else-if="boite">
            <UiList>
                <div class="boite">
                    <span class="text">
                        <strong>{{ boite.name }}</strong>
                        <span v-if="expiry" class="help" :class="{ urgent }">
                            {{ expiry }}
                        </span>
                    </span>
                    <strong>
                        {{ formatContent(boite.quantity, boite.unit) }}
                    </strong>
                </div>
            </UiList>

            <UiButton :disabled="loading" @click="store">
                Ranger dans l'armoire
            </UiButton>
            <UiButton
                v-if="boite.medicamentId === null"
                look="secondary"
                :disabled="loading"
                @click="choose"
            >
                Compléter la fiche
            </UiButton>
            <UiButton look="secondary" :disabled="loading" @click="reset">
                Scanner une autre boîte
            </UiButton>
        </template>

        <template v-else>
            <div class="scan">
                <ScanBarcode :size="56" />
                <p class="help">
                    Prends en photo le petit code carré de la boîte, bien à plat
                    et de près.
                </p>
            </div>

            <UiButton :disabled="loading" @click="input?.click()">
                {{ loading ? 'Lecture du code...' : 'Prendre une photo' }}
            </UiButton>
            <UiButton
                v-if="!direct"
                look="secondary"
                :disabled="loading"
                @click="writeName"
            >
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
import { readBoiteCode } from '~/utils/barcode'
import { getToday } from '~/utils/month'
import { describeExpiry, formatContent, isUrgent } from '~/utils/pharmacie'
import type { Medicament, ScannedBoite } from '~/utils/pharmacie.type'

const props = defineProps<{
    medicaments?: Medicament[]
    // Dans un formulaire : la boîte lue le remplit tout de suite
    direct?: boolean
}>()

const emit = defineEmits<{
    boite: [boite: ScannedBoite]
    stored: [name: string]
    // « Écrire le nom », sans code
    write: []
}>()

const open = defineModel<boolean>('open', { required: true })
const api = useApi(pharmacieURL)
const { errorMessage, loading, send } = useRequest()

const input = useTemplateRef('input')
const boite = ref<ScannedBoite | null>(null)
const name = ref('')

const expiry = computed(() =>
    describeExpiry(boite.value?.expiresOn ?? null, getToday())
)
const urgent = computed(
    () =>
        boite.value !== null && isUrgent({ id: 0, ...boite.value }, getToday())
)
const title = computed(() => {
    if (!boite.value) return 'Scanner une boîte'

    return boite.value.name ? 'Médicament trouvé' : 'Médicament inconnu'
})

const reset = () => {
    boite.value = null
    name.value = ''
    errorMessage.value = ''
}

watch(open, (isOpen) => {
    if (isOpen) reset()
})

const choose = () => {
    const chosen = boite.value!
    open.value = false
    emit('boite', chosen)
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
        const read = await readBoiteCode(file).catch(() => null)

        if (!read) {
            throw {
                data: {
                    message:
                        'Aucun code lisible. Rapproche-toi, avec plus de lumière.',
                },
            }
        }

        try {
            const found = await api<Omit<ScannedBoite, 'expiresOn'>>(
                `codes/${read.code}`
            )
            boite.value = { ...found, expiresOn: read.expiresOn }
        } catch (error) {
            // Inconnu, ou base publique en panne : on écrit le nom
            const { statusCode } = error as { statusCode?: number }

            if (statusCode !== 404 && statusCode !== 503) throw error

            boite.value = {
                ...read,
                medicamentId: null,
                name: '',
                quantity: null,
                unit: 'piece',
            }
        }
    })

    // Fermé pendant la recherche : la boîte n'est plus attendue
    if (isRead && open.value && props.direct) choose()
}

// Un nom déjà dans l'armoire ajoute une boîte à sa fiche
const nameBoite = () => {
    const chosen = name.value.trim()

    if (!chosen) return

    const known = props.medicaments?.find(
        (item) => item.name.toLowerCase() === chosen.toLowerCase()
    )

    boite.value = {
        ...boite.value!,
        name: known?.name ?? chosen,
        medicamentId: known?.id ?? null,
        unit: known?.unit ?? 'piece',
    }
    if (!known) choose()
}

const store = async () => {
    const { medicamentId, name, unit, ...rest } = boite.value!
    const isStored = await send(() =>
        medicamentId === null
            ? api('', {
                  method: 'POST',
                  body: { ...rest, name, unit, usages: [] },
              })
            : api(`${medicamentId}/boites`, { method: 'POST', body: rest })
    )

    if (!isStored) return

    open.value = false
    emit('stored', name)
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

.boite {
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

    .urgent {
        color: var(--color-error);
    }
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
