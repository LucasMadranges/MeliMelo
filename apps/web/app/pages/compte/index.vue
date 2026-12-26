<template>
    <main>
        <UiHeader title="Mon compte" class="header">
            <template #left>
                <UiButtonBack fallback="/" />
            </template>
        </UiHeader>

        <div class="content">
            <form @submit.prevent="save">
                <UiPhotoField
                    v-model="fields.photoId"
                    v-model:loading="isUploading"
                    label="Photo de profil"
                    round
                    selfie
                >
                    <UiAvatar :person="fields" :size="96" />
                </UiPhotoField>

                <UiField label="Prénom">
                    <input
                        v-model="fields.firstName"
                        autocomplete="given-name"
                        maxlength="60"
                        required
                    />
                </UiField>

                <UiField label="Nom">
                    <input
                        v-model="fields.lastName"
                        autocomplete="family-name"
                        maxlength="60"
                        required
                    />
                </UiField>

                <UiField label="E-mail">
                    <input
                        v-model="fields.email"
                        type="email"
                        autocomplete="email"
                        required
                    />
                </UiField>

                <div v-if="isNewEmail" class="confirmation">
                    <UiField label="Mot de passe actuel">
                        <input
                            v-model="currentPassword"
                            type="password"
                            autocomplete="current-password"
                            required
                        />
                    </UiField>

                    <p>
                        Demandé pour changer ton e-mail. Tu te connecteras
                        ensuite avec la nouvelle adresse.
                    </p>
                </div>

                <p v-if="errorMessage" class="error" role="alert">
                    {{ errorMessage }}
                </p>

                <UiButton type="submit" :disabled="loading || isUploading">
                    Enregistrer
                </UiButton>

                <p v-if="message" role="status">{{ message }}</p>
            </form>

            <UiList title="Sécurité">
                <UiIconRow
                    :icon="KeyRound"
                    name="Mot de passe"
                    :details="['Modifier le mot de passe']"
                    @click="openPassword"
                />
            </UiList>

            <CompteSignOut />
        </div>

        <ComptePasswordDialog
            v-model:open="isPasswordOpen"
            @saved="message = 'Mot de passe modifié'"
        />
    </main>
</template>

<script setup lang="ts">
import { KeyRound } from '@lucide/vue'
import type { Me } from '~/composables/me.type'

const api = useApi('/api')
const me = useMe()

const getFields = () => ({
    photoId: me.value?.photoId ?? null,
    firstName: me.value?.firstName ?? '',
    lastName: me.value?.lastName ?? '',
    email: me.value?.email ?? '',
})

const fields = ref(getFields())
const currentPassword = ref('')
const isUploading = ref(false)
const isPasswordOpen = ref(false)
const message = ref('')
const { errorMessage, loading, send } = useRequest()

const isNewEmail = computed(
    () => fields.value.email.trim().toLowerCase() !== me.value?.email
)

watch(
    fields,
    () => {
        message.value = ''
    },
    { deep: true }
)

const openPassword = () => {
    message.value = ''
    isPasswordOpen.value = true
}

const save = async () => {
    const isSaved = await send(async () => {
        me.value = await api<Me>('me', {
            method: 'PUT',
            body: {
                ...fields.value,
                currentPassword: isNewEmail.value
                    ? currentPassword.value
                    : undefined,
            },
        })
    })

    if (!isSaved) return

    fields.value = getFields()
    currentPassword.value = ''
    // Après le watch ci-dessus, qui efface le message
    await nextTick()
    message.value = 'Enregistré'
}
</script>

<style scoped>
main {
    min-height: 100dvh;

    .header {
        border-bottom-left-radius: var(--radius-panel);
        border-bottom-right-radius: var(--radius-panel);
        padding-bottom: 24px;
    }

    .content,
    form {
        display: flex;
        flex-direction: column;
        gap: 24px;
    }

    .content {
        padding: 24px var(--page-margin) var(--bottom-margin);
    }

    .confirmation {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    p {
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }

    .error {
        color: var(--color-error);
    }
}
</style>
