<template>
    <main>
        <UiHeader title="Fidélité">
            <template #left>
                <UiLink href="/" aria-label="Accueil">
                    <House :size="20" />
                </UiLink>
            </template>
        </UiHeader>

        <UiPage :error="error">
            <div v-if="!cartes.length && !error" class="empty">
                <span class="icon"><CreditCard :size="56" /></span>
                <h2>Aucune carte</h2>
                <p>
                    Ajoute vos cartes de fidélité pour les avoir toujours sur
                    vous, celles de l'autre aussi.
                </p>
                <UiButton @click="dialog?.open()">Ajouter une carte</UiButton>
            </div>

            <template v-else-if="!error">
                <RecettesSearch v-model="query" label="Chercher une carte" />

                <UiButton @click="dialog?.open()">Ajouter une carte</UiButton>

                <section v-for="group in groups" :key="group.title">
                    <h2>{{ group.title }}</h2>
                    <div class="cartes">
                        <FideliteCarteTile
                            v-for="carte in group.cartes"
                            :key="carte.id"
                            :carte="carte"
                        />
                    </div>
                </section>

                <p v-if="!groups.length">Aucune carte trouvée.</p>
            </template>
        </UiPage>

        <FideliteCarteDialog ref="dialog" :refresh="refresh" />
    </main>
</template>

<script setup lang="ts">
import { CreditCard, House } from '@lucide/vue'
import { groupCartes } from '~/utils/fidelite'

const { data: cartes, error, refresh } = await useCartes()

const query = ref('')
const groups = computed(() => groupCartes(cartes.value, query.value))
const dialog = useTemplateRef('dialog')
</script>

<style scoped>
main {
    min-height: 100dvh;
}

section {
    display: flex;
    flex-direction: column;
    gap: 12px;

    h2 {
        font-size: var(--text-tertiary-header);
    }
}

.cartes {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(150px, 45%), 1fr));
    gap: 12px;
}

.empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    padding-top: 24px;
    text-align: center;

    .icon {
        display: flex;
        align-items: center;
        justify-content: center;

        border-radius: var(--radius-round);
        background-color: var(--color-soft);
        width: 112px;
        height: 112px;
    }

    p {
        color: var(--color-text-soft);
        max-width: 320px;
    }
}
</style>
