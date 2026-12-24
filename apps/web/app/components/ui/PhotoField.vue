<template>
    <fieldset>
        <legend>Photo (facultatif)</legend>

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
                            capture="environment"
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

        <p v-if="loading" role="status">Envoi de la photo...</p>
        <p v-if="errorMessage" class="error" role="alert">
            {{ errorMessage }}
        </p>
    </fieldset>
</template>

<script setup lang="ts">
import { Camera, Image as ImageIcon, X } from '@lucide/vue'

defineProps<{
    round?: boolean
}>()

const photoId = defineModel<number | null>({ required: true })
// Partagé avec le formulaire, pour ne pas enregistrer avant la fin de l'envoi
const loading = defineModel<boolean>('loading', { required: true })
const api = useApi('/api/animaux')
const { errorMessage, send } = useRequest()

const choose = async (event: Event) => {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    // Permet de choisir deux fois de suite le même fichier
    input.value = ''

    if (!file) return

    loading.value = true
    await send(async () => {
        const body = new FormData()
        body.append('photo', await readPhoto(file), 'photo.jpg')
        const created = await api<{ id: number }>('photos', {
            method: 'POST',
            body,
        })
        photoId.value = created.id
    })
    loading.value = false
}

const readPhoto = (file: File) =>
    shrinkPhoto(file).catch(() => {
        throw { data: { message: 'Cette photo ne peut pas être lue' } }
    })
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
