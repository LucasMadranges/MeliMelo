<template>
    <UiDialog
        v-model:open="isOpen"
        :title="created ? 'Calendrier créé' : 'Nouveau calendrier'"
    >
        <template v-if="created">
            <div class="created">
                <span
                    class="dot"
                    :style="{ backgroundColor: fields.color }"
                ></span>
                <span>
                    <strong>{{ created.name }}</strong>
                    <small>
                        {{
                            created.invited
                                ? `Invitation envoyée à ${guest?.firstName}`
                                : 'Visible par toi seulement'
                        }}
                    </small>
                </span>
            </div>

            <p v-if="created.invited">
                {{ guest?.firstName }} doit encore l'accepter, dans l'app
                Calendrier de son iPhone. Le calendrier apparaîtra ensuite chez
                vous deux.
            </p>
            <p v-else-if="guest" role="alert">
                L'invitation n'est pas partie. Touche le calendrier dans les
                réglages pour réessayer.
            </p>

            <UiButton @click="isOpen = false">Terminé</UiButton>
        </template>

        <form v-else @submit.prevent="save">
            <UiField label="Nom">
                <input v-model="fields.name" maxlength="60" required />
            </UiField>

            <UiColors v-model="fields.color" :colors="colors" />

            <CalendrierGuests
                v-model="fields.personneId"
                v-model:email="fields.email"
                :comptes="comptes"
            />

            <p v-if="guest" class="note">
                {{ guest.firstName }} recevra une invitation à accepter sur son
                iPhone.
            </p>
            <p v-if="errorMessage" class="error" role="alert">
                {{ errorMessage }}
            </p>

            <UiButton type="submit" :disabled="loading">
                {{ guest ? `Créer et inviter ${guest.firstName}` : 'Créer' }}
            </UiButton>
        </form>
    </UiDialog>
</template>

<script setup lang="ts">
import { calendrierColors } from '~/utils/calendrier'
import type { CompteIcloud } from '~/utils/calendrier.type'

const props = defineProps<{
    comptes: CompteIcloud[]
}>()

const emit = defineEmits<{
    saved: []
}>()

const colors = calendrierColors.map((color) => ({
    ...color,
    background: color.value,
}))

const api = useApi(calendrierURL)
const { errorMessage, loading, send } = useRequest()
const isOpen = ref(false)
const created = ref<{ name: string; invited: boolean } | null>(null)
const fields = reactive({
    name: '',
    color: colors[0]!.value,
    personneId: null as string | null,
    email: '',
})

const guest = computed(() =>
    props.comptes.find(({ id }) => id === fields.personneId)
)

const open = () => {
    created.value = null
    fields.name = ''
    fields.color = colors[0]!.value
    fields.personneId = null
    fields.email = ''
    errorMessage.value = ''
    isOpen.value = true
}

const save = () =>
    send(async () => {
        created.value = await api<{ name: string; invited: boolean }>(
            'calendriers',
            {
                method: 'POST',
                body: { ...fields, email: fields.email || null },
            }
        )
        emit('saved')
    })

defineExpose({ open })
</script>

<style scoped>
form {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.created {
    display: flex;
    align-items: center;
    gap: 12px;
    border-radius: var(--radius-card);
    background-color: var(--color-card);
    padding: 16px;
    overflow-wrap: anywhere;

    strong,
    small {
        display: block;
    }

    strong {
        font-weight: 500;
    }

    small {
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }
}

.dot {
    flex-shrink: 0;
    border-radius: var(--radius-round);
    width: 12px;
    height: 12px;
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
