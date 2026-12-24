<template>
    <main>
        <UiHeader title="Animaux" class="header">
            <template #left>
                <UiLink href="/" aria-label="Accueil">
                    <House :size="20" />
                </UiLink>
            </template>

            <template v-if="chatId">
                <AnimauxChats
                    :chats="chats"
                    :current-id="chatId"
                    :tab="tab"
                    @add="dialog?.open()"
                />
                <UiTabs label="Animaux" :links="links" />
            </template>
        </UiHeader>

        <slot />

        <AnimauxChatDialog ref="dialog" />
    </main>
</template>

<script setup lang="ts">
import { House } from '@lucide/vue'

const tabs = [
    { label: 'Fiche', name: 'fiche' },
    { label: 'Poids', name: 'poids' },
    { label: 'Soins', name: 'soins' },
    { label: 'Rendez-vous', name: 'rendez-vous' },
    { label: 'Alimentation', name: 'alimentation' },
]

const route = useRoute()
const dialog = useTemplateRef('dialog')
const { data: chats } = await useChats()

const chatId = computed(() => Number(route.params.chatId) || null)
const tab = computed(() => route.path.split('/')[3] ?? 'fiche')
const links = computed(() =>
    tabs.map(({ label, name }) => ({
        label,
        path: `/animaux/${chatId.value}/${name}`,
    }))
)
</script>

<style scoped>
main {
    min-height: 100dvh;

    .header {
        border-bottom-left-radius: var(--radius-panel);
        border-bottom-right-radius: var(--radius-panel);
        padding-bottom: 24px;
    }
}
</style>
