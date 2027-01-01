<template>
    <UiDialog v-model:open="open" :title="title">
        <p v-if="errorMessage" class="error" role="alert">
            {{ errorMessage }}
        </p>

        <button type="button" :disabled="loading" @click="camera?.click()">
            <Camera :size="24" />
            <span>
                <strong>
                    {{
                        errorMessage ? 'Reprendre la photo' : 'Prendre en photo'
                    }}
                </strong>
                <span>Pour une carte en plastique</span>
            </span>
        </button>

        <button type="button" :disabled="loading" @click="album?.click()">
            <ImageIcon :size="24" />
            <span>
                <strong>Choisir dans l'album</strong>
                <span>
                    Pour une carte de Wallet : fais d'abord une capture d'écran
                    de la carte
                </span>
            </span>
        </button>

        <button type="button" :disabled="loading" @click="write">
            <Pencil :size="24" />
            <span>
                <strong>Taper le numéro</strong>
                <span>Si le code est abîmé ou illisible</span>
            </span>
        </button>

        <p v-if="loading" class="help" role="status">Lecture du code...</p>

        <input
            ref="camera"
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            @change="read"
        />
        <input ref="album" type="file" accept="image/*" hidden @change="read" />
    </UiDialog>
</template>

<script setup lang="ts">
import { Camera, Image as ImageIcon, Pencil } from '@lucide/vue'
import { readCarteCode } from '~/utils/barcode'
import type { CarteCode } from '~/utils/fidelite.type'

defineProps<{
    title: string
}>()

const emit = defineEmits<{
    code: [code: CarteCode]
    write: []
}>()

const open = defineModel<boolean>('open', { required: true })
const camera = useTemplateRef('camera')
const album = useTemplateRef('album')
const loading = ref(false)
const errorMessage = ref('')

watch(open, (isOpen) => {
    if (isOpen) errorMessage.value = ''
})

const write = () => {
    open.value = false
    emit('write')
}

const read = async (event: Event) => {
    const target = event.target as HTMLInputElement
    const file = target.files?.[0]
    // Permet de choisir deux fois de suite le même fichier
    target.value = ''

    if (!file) return

    loading.value = true
    errorMessage.value = ''
    const code = await readCarteCode(file).catch(() => null)
    loading.value = false

    // Fermé pendant la lecture : le code n'est plus attendu
    if (!open.value) return

    if (!code) {
        errorMessage.value =
            "Aucun code trouvé sur cette photo. Rapproche-toi, évite les reflets et garde tout le code dans l'image."
    } else if (code === 'special') {
        errorMessage.value =
            "Ce code est d'un type que l'app ne sait pas recopier à l'identique : il risquerait de ne pas passer en caisse."
    } else {
        open.value = false
        emit('code', code)
    }
}
</script>

<style scoped>
button {
    display: flex;
    align-items: center;
    gap: 16px;

    border: none;
    border-radius: var(--radius-card);
    background-color: var(--color-card);
    padding: 14px 16px;
    line-height: inherit;
    text-align: left;
    cursor: pointer;

    &:disabled {
        opacity: 0.5;
        cursor: default;
    }

    svg {
        flex-shrink: 0;
    }

    > span {
        display: flex;
        flex-direction: column;
        gap: 2px;

        > span {
            color: var(--color-text-soft);
            font-size: var(--text-note);
        }
    }

    strong {
        font-weight: 500;
    }
}

.help {
    color: var(--color-text-soft);
    text-align: center;
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
