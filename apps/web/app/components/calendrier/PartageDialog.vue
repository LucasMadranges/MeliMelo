<template>
    <UiDialog v-model:open="isOpen" :title="calendrier?.name ?? ''">
        <p v-if="!partage && loading">Chargement…</p>

        <template v-else-if="partage?.people.length">
            <section>
                <h3>Partagé avec</h3>
                <ul>
                    <li v-for="(person, index) in partage.people" :key="index">
                        <UiAvatar
                            :person="{ firstName: person.name, photoId: null }"
                            :size="40"
                        />
                        <span>
                            <strong>{{ person.name }}</strong>
                            <small>
                                {{
                                    person.accepted
                                        ? 'Invitation acceptée'
                                        : 'Invitation envoyée'
                                }}
                            </small>
                        </span>
                    </li>
                </ul>
            </section>
            <p class="note">
                Pour changer le partage, passe par l'app Calendrier de ton
                iPhone.
            </p>
        </template>

        <form v-else-if="partage" @submit.prevent="invite">
            <CalendrierGuests
                v-model="personneId"
                v-model:email="email"
                :comptes="comptes"
            />

            <p v-if="guest" class="note">
                {{ guest.firstName }} verra tout ce que contient ce calendrier,
                et pourra le modifier.
            </p>

            <UiButton v-if="guest" type="submit" :disabled="loading">
                Inviter {{ guest.firstName }}
            </UiButton>
        </form>

        <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>
    </UiDialog>
</template>

<script setup lang="ts">
import type { Calendrier, CompteIcloud, Partage } from '~/utils/calendrier.type'

const props = defineProps<{
    comptes: CompteIcloud[]
}>()

const emit = defineEmits<{
    saved: []
}>()

const api = useApi(calendrierURL)
const { errorMessage, loading, send } = useRequest()
const isOpen = ref(false)
const calendrier = ref<Calendrier | null>(null)
const partage = ref<Partage | null>(null)
const personneId = ref<string | null>(null)
const email = ref('')

const guest = computed(() =>
    props.comptes.find(({ id }) => id === personneId.value)
)

const load = async (id: number) => {
    const result = await api<Partage>(`calendriers/${id}/partage`)

    // Un autre calendrier a pu être ouvert entre-temps
    if (calendrier.value?.id === id) partage.value = result
}

const open = (item: Calendrier) => {
    calendrier.value = item
    partage.value = null
    personneId.value = null
    email.value = ''
    isOpen.value = true

    return send(() => load(item.id))
}

const invite = () =>
    send(async () => {
        const { id } = calendrier.value!

        await api(`calendriers/${id}/invitations`, {
            method: 'POST',
            body: { personneId: personneId.value, email: email.value || null },
        })
        await load(id)
        emit('saved')
    })

defineExpose({ open })
</script>

<style scoped>
form,
section {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

section {
    gap: 8px;
}

h3 {
    font-family: inherit;
    font-size: var(--text-note);
    font-weight: 500;
}

ul {
    border-radius: var(--radius-card);
    background-color: var(--color-card);
    padding: 4px 16px;
    list-style: none;
}

li {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 0;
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

.note {
    color: var(--color-text-soft);
    font-size: var(--text-note);
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
