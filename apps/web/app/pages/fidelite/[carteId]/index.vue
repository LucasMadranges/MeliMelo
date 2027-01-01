<template>
    <main>
        <UiHeader :title="carte?.name ?? 'Fidélité'">
            <template #left>
                <UiButtonBack fallback="/fidelite" />
            </template>
            <template v-if="carte" #right>
                <button
                    type="button"
                    class="favorite"
                    :aria-pressed="carte.favorite"
                    aria-label="Favori"
                    :disabled="loading"
                    @click="toggleFavorite"
                >
                    <Heart
                        :size="20"
                        :fill="carte.favorite ? 'currentColor' : 'none'"
                    />
                </button>
            </template>
        </UiHeader>

        <UiPage :error="error">
            <template v-if="carte">
                <div class="carte" :style="getCarteStyle(carte.color)">
                    <div>
                        <h2>{{ carte.name }}</h2>
                        <p>
                            {{
                                carte.owner
                                    ? `Carte de ${carte.owner}`
                                    : 'Carte pour les deux'
                            }}
                        </p>
                    </div>

                    <div class="code">
                        <FideliteCodeImage
                            class="image"
                            :code="carte.code"
                            :format="carte.format"
                        />
                        <strong>{{ formatCode(carte) }}</strong>
                    </div>
                </div>

                <p v-if="errorMessage" class="error" role="alert">
                    {{ errorMessage }}
                </p>

                <p class="help">
                    Le lecteur ne le lit pas ? Monte la luminosité de ton écran,
                    ou donne le numéro.
                </p>

                <section v-if="carte.notes">
                    <h2>Notes</h2>
                    <p class="notes">{{ carte.notes }}</p>
                </section>

                <UiButton look="secondary" @click="dialog?.open(carte)">
                    Modifier la carte
                </UiButton>
            </template>
        </UiPage>

        <FideliteCarteDialog
            ref="dialog"
            :refresh="refresh"
            @removed="navigateTo('/fidelite', { replace: true })"
        />
    </main>
</template>

<script setup lang="ts">
import { Heart } from '@lucide/vue'
import { formatCode, getCarteStyle } from '~/utils/fidelite'

const api = useApi('/api')
const { errorMessage, loading, send } = useRequest()
const { carte, error, refresh } = await useCarte()
const dialog = useTemplateRef('dialog')

const toggleFavorite = () =>
    send(async () => {
        await api(`fidelite/${carte.value!.id}/favori`, {
            method: 'PUT',
            body: { favorite: !carte.value!.favorite },
        })
        await refresh()
    })
</script>

<style scoped>
main {
    min-height: 100dvh;
}

.favorite {
    display: flex;
    border: none;
    border-radius: var(--radius-round);
    background-color: var(--color-card);
    padding: 12px;
    cursor: pointer;

    &[aria-pressed='true'] {
        color: var(--color-error);
    }
}

.carte {
    display: flex;
    flex-direction: column;
    gap: 16px;

    border-radius: var(--radius-card);
    padding: 16px;
    overflow-wrap: anywhere;

    h2 {
        font-size: var(--text-primary-header);
    }

    p {
        font-size: var(--text-note);
    }
}

/* Fond blanc et marges vides : les lecteurs en ont besoin */
.code {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;

    border-radius: var(--radius-field);
    background-color: white;
    padding: 24px 8px;
    color: var(--color-black);

    .image {
        width: 100%;
        height: auto;
        max-height: 264px;
    }

    strong {
        font-weight: 500;
        text-align: center;
    }
}

.help {
    color: var(--color-text-soft);
    font-size: var(--text-note);
}

section {
    display: flex;
    flex-direction: column;
    gap: 12px;

    h2 {
        font-size: var(--text-tertiary-header);
    }
}

.notes {
    border-radius: var(--radius-card);
    background-color: var(--color-card);
    padding: 16px;
    overflow-wrap: anywhere;
    white-space: pre-line;
}

.error {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
