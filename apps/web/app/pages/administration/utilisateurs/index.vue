<template>
    <div class="comptes">
        <p v-if="error" class="error" role="alert">
            Chargement impossible, réessaie plus tard
        </p>

        <p v-if="message" class="message" role="status">{{ message }}</p>

        <UiList v-if="activeComptes.length" title="Comptes actifs">
            <ComptesRow
                v-for="compte in activeComptes"
                :key="compte.id"
                :compte="compte"
                clickable
                @click="openDetails(compte)"
            >
                {{ compte.email }}
            </ComptesRow>
        </UiList>

        <UiList v-if="invitations.length" title="Invitations en attente">
            <ComptesRow
                v-for="compte in invitations"
                :key="compte.id"
                :compte="compte"
                clickable
                @click="openDetails(compte)"
            >
                {{ getExpiry(compte) }}
            </ComptesRow>
        </UiList>

        <UiButton @click="isInviting = true">Inviter une personne</UiButton>

        <ComptesInviteDialog
            v-model:open="isInviting"
            @invited="showSentMessage"
        />
        <ComptesDetailsDialog
            v-model:open="isDetailsOpen"
            :compte="selected"
            @resent="showSentMessage"
            @removed="refreshList"
        />
    </div>
</template>

<script setup lang="ts">
import type { Compte } from '~/components/comptes/compte.type'

const api = useApi('/api')
const {
    data: comptes,
    error,
    refresh,
} = await useAsyncData('comptes', () => api<Compte[]>('comptes'), {
    default: () => [],
})

const selected = ref<Compte | null>(null)
const isDetailsOpen = ref(false)
const isInviting = ref(false)
const message = ref('')

const activeComptes = computed(() =>
    comptes.value.filter(({ invitedAt }) => !invitedAt)
)
const invitations = computed(() =>
    comptes.value.filter(({ invitedAt }) => invitedAt)
)

const getExpiry = ({ expiresAt }: Compte) => {
    const isExpired = new Date(expiresAt!) < new Date()

    return `${isExpired ? 'Expirée depuis le' : 'Expire le'} ${formatTimestamp(expiresAt!)}`
}

const openDetails = (compte: Compte) => {
    message.value = ''
    selected.value = compte
    isDetailsOpen.value = true
}

const refreshList = async () => {
    message.value = ''
    await refresh()
}

const showSentMessage = async (email: string) => {
    await refreshList()
    message.value = `Invitation envoyée à ${email}`
}
</script>

<style scoped>
.comptes {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: 24px var(--page-margin) var(--bottom-margin);

    .message {
        border-radius: var(--radius-card);
        background-color: var(--color-lagoon-soft);
        padding: 16px;
        font-weight: 500;
        overflow-wrap: anywhere;
    }

    .error {
        color: var(--color-error);
    }
}
</style>
