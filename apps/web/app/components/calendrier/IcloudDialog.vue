<template>
    <UiDialog v-model:open="isOpen" title="Connecter iCloud">
        <form @submit.prevent="link">
            <p>
                Il te faut un mot de passe pour application, créé sur
                icloud.com. Ce n'est pas ton mot de passe habituel.
            </p>

            <UiButton look="secondary" @click="openIcloud">
                Ouvrir icloud.com
            </UiButton>

            <UiField label="Identifiant Apple">
                <input
                    v-model="appleId"
                    type="email"
                    autocomplete="off"
                    required
                />
            </UiField>

            <div class="password">
                <div class="label">
                    <label :for="id">Mot de passe pour application</label>
                    <button
                        type="button"
                        aria-label="Comment l'obtenir ?"
                        :aria-expanded="isHelpOpen"
                        :aria-controls="`${id}-help`"
                        @click="isHelpOpen = !isHelpOpen"
                    >
                        <Info :size="20" />
                    </button>
                </div>

                <div v-show="isHelpOpen" :id="`${id}-help`" class="help">
                    <strong>Comment l'obtenir ?</strong>
                    <ol>
                        <li>Va sur <b>icloud.com</b></li>
                        <li>Connecte-toi avec ton compte Apple</li>
                        <li>
                            Clique sur ton compte en haut à droite, puis sur
                            <b>Gérer le compte Apple</b>
                        </li>
                        <li>
                            Dans Connexion et sécurité, clique sur
                            <b>Mots de passe pour application</b>
                        </li>
                        <li>Crée un mot de passe avec le petit <b>+</b></li>
                        <li>Donne-lui un nom, par exemple <b>MéliMélo</b></li>
                        <li>Entre le mot de passe de ton compte Apple</li>
                        <li>Copie le code affiché et colle-le ici</li>
                    </ol>
                </div>

                <input
                    :id="id"
                    v-model="password"
                    type="password"
                    autocomplete="off"
                    maxlength="100"
                    required
                />
            </div>

            <p class="note">
                Il est gardé chiffré sur votre serveur. Tu peux le supprimer
                chez Apple à tout moment.
            </p>

            <p v-if="errorMessage" class="error" role="alert">
                {{ errorMessage }}
            </p>

            <UiButton type="submit" :disabled="loading">
                {{ loading ? 'Connexion…' : 'Connecter' }}
            </UiButton>
        </form>
    </UiDialog>
</template>

<script setup lang="ts">
import { Info } from '@lucide/vue'

const emit = defineEmits<{
    linked: []
}>()

const api = useApi(calendrierURL)
const { errorMessage, loading, send } = useRequest()
const id = useId()
const isOpen = ref(false)
const isHelpOpen = ref(false)
const appleId = ref('')
const password = ref('')

// Le mot de passe ne reste pas en mémoire une fois le panneau fermé
watch(isOpen, () => {
    password.value = ''
    isHelpOpen.value = false
    errorMessage.value = ''
})

const open = () => {
    isOpen.value = true
}

const openIcloud = () => window.open('https://www.icloud.com', '_blank')

const link = async () => {
    const isLinked = await send(() =>
        api('icloud', {
            method: 'PUT',
            body: { appleId: appleId.value, password: password.value },
        })
    )
    if (!isLinked) return

    isOpen.value = false
    emit('linked')
}

defineExpose({ open })
</script>

<style scoped>
form {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.password {
    display: flex;
    flex-direction: column;
    gap: 8px;

    input {
        border: 1px solid var(--color-border);
        border-radius: var(--radius-field);
        background-color: var(--color-card);
        padding: 12px 16px;
        width: 100%;
        height: 56px;
    }
}

.label {
    display: flex;
    align-items: center;

    label {
        font-size: var(--text-note);
        font-weight: 500;
    }

    /* Zone de 44 px sans écarter le champ */
    button {
        display: flex;
        border: none;
        background: none;
        color: var(--color-lagoon);
        padding: 12px;
        margin: -12px 0;
        cursor: pointer;
    }
}

.help {
    border-radius: var(--radius-field);
    background-color: var(--color-amber-soft);
    padding: 16px;
    font-size: var(--text-note);

    strong {
        font-weight: 500;
    }

    ol {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 8px;
        padding-left: 20px;
    }
}

.note {
    margin-top: -8px;
    color: var(--color-text-soft);
    font-size: var(--text-note);
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
