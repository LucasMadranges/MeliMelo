<template>
    <fieldset>
        <legend>{{ label }}</legend>

        <div class="photo-field" :class="{ round }">
            <span class="preview">
                <img v-if="photoId" :src="getPhotoUrl(photoId)" alt="" />
                <slot v-else />
            </span>

            <div class="actions">
                <template v-if="photoId">
                    <label>
                        <Camera :size="20" />
                        Changer la photo
                        <input
                            type="file"
                            accept="image/*"
                            :disabled="loading"
                            @change="choose"
                        />
                    </label>
                    <button type="button" @click="photoId = null">
                        <X :size="20" />
                        Retirer la photo
                    </button>
                </template>

                <template v-else>
                    <label>
                        <Camera :size="20" />
                        Prendre une photo
                        <input
                            type="file"
                            accept="image/*"
                            :capture="selfie ? 'user' : 'environment'"
                            :disabled="loading"
                            @change="choose"
                        />
                    </label>
                    <label>
                        <ImageIcon :size="20" />
                        Choisir dans l'album
                        <input
                            type="file"
                            accept="image/*"
                            :disabled="loading"
                            @change="choose"
                        />
                    </label>
                </template>
            </div>
        </div>

        <p v-if="loading" role="status">Chargement de la photo...</p>
        <p v-if="errorMessage" class="error" role="alert">
            {{ errorMessage }}
        </p>

        <UiPhotoCrop
            v-model:open="isCropping"
            :image="image"
            @validate="sendCrop"
        />
    </fieldset>
</template>

<script setup lang="ts">
import { Camera, Image as ImageIcon, X } from '@lucide/vue'

const props = withDefaults(
    defineProps<{
        label?: string
        // Ronde, donc recadrée avant l'envoi
        round?: boolean
        // Ouvre la caméra avant du téléphone
        selfie?: boolean
    }>(),
    { label: 'Photo (facultatif)' }
)

const photoId = defineModel<number | null>({ required: true })
// Partagé avec le formulaire, pour ne pas enregistrer avant la fin de l'envoi
const loading = defineModel<boolean>('loading', { required: true })
const api = useApi('/api')
const { errorMessage, send } = useRequest()

const image = shallowRef<HTMLImageElement | null>(null)
const isCropping = ref(false)

const releaseImage = () => {
    if (image.value) closePhoto(image.value)
    image.value = null
}

onBeforeUnmount(releaseImage)

const choose = async (event: Event) => {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    // Permet de choisir deux fois de suite le même fichier
    input.value = ''

    if (!file) return

    await run(async () => {
        const loaded = await loadPhoto(file).catch(() => {
            throw { data: { message: 'Cette photo ne peut pas être lue' } }
        })
        releaseImage()
        image.value = loaded

        if (props.round) isCropping.value = true
        else await upload(await shrinkPhoto(loaded))
    })
}

const sendCrop = async (crop: Crop) => {
    isCropping.value = false
    await run(async () => upload(await cropPhoto(image.value!, crop)))
}

const run = async (action: () => Promise<void>) => {
    loading.value = true
    await send(action)
    loading.value = false
}

const upload = async (photo: Blob) => {
    const body = new FormData()
    body.append('photo', photo, 'photo.jpg')
    const created = await api<{ id: number }>('photos', {
        method: 'POST',
        body,
    })
    photoId.value = created.id
}
</script>

<style scoped>
fieldset {
    border: none;
    min-width: 0;

    legend {
        margin-bottom: 8px;
        font-size: var(--text-note);
        font-weight: 500;
    }

    .photo-field {
        display: flex;
        align-items: center;
        gap: 12px;
    }

    .preview {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;

        border-radius: var(--radius-field);
        background-color: var(--color-rose-soft);
        width: 96px;
        height: 96px;
        overflow: hidden;

        img {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }
    }

    .round .preview {
        border-radius: var(--radius-round);
    }

    .actions {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-width: 0;
    }

    label,
    button {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;

        border: none;
        border-radius: var(--radius-round);
        background-color: var(--color-card);
        padding: 8px 12px;
        min-height: 44px;
        font-size: var(--text-note);
        font-weight: 500;
        cursor: pointer;

        &:has(:focus-visible) {
            outline: 2px solid var(--color-lagoon);
            outline-offset: 2px;
        }
    }

    input {
        position: absolute;
        inset: 0;
        opacity: 0;
        width: 100%;
        cursor: pointer;

        &::file-selector-button {
            cursor: pointer;
        }
    }

    p {
        margin-top: 8px;
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }

    .error {
        color: var(--color-error);
    }
}
</style>
