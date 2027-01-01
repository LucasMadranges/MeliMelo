<template>
    <main>
        <UiHeader :title="personne?.name ?? 'Anniversaires'">
            <template #left>
                <UiButtonBack fallback="/anniversaires" />
            </template>
        </UiHeader>

        <UiPage :error="error ?? ideesError">
            <template v-if="personne">
                <div class="personne">
                    <UiAvatar
                        :person="{
                            firstName: personne.name,
                            photoId: personne.photoId,
                        }"
                        :size="96"
                        :class="{ linked: personne.userId }"
                    />
                    <h1>{{ personne.name }}</h1>
                    <p>{{ describeBirthday(personne, getToday()) }}</p>
                    <span class="groupe">{{ groupes[personne.groupe] }}</span>
                </div>

                <section v-if="!ideesError">
                    <h2>{{ isOwn ? 'Mes envies' : 'Idées cadeaux' }}</h2>

                    <p v-if="personne.userId" class="secret">
                        <Gift :size="20" />
                        {{
                            isOwn
                                ? "C'est ta fiche : les idées des autres restent secrètes. Note ici ce qui te ferait plaisir, ils le verront."
                                : `${personne.name} ne voit pas tes idées, seulement les siennes.`
                        }}
                    </p>

                    <UiList v-if="ideas.length">
                        <AnniversairesIdeeRow
                            v-for="idee in ideas"
                            :key="idee.id"
                            :idee="idee"
                            :can-buy="!isOwn"
                            @buy="buy(idee, $event)"
                            @edit="ideeDialog?.open(idee)"
                        />
                    </UiList>

                    <p v-if="errorMessage" class="error" role="alert">
                        {{ errorMessage }}
                    </p>

                    <UiButton look="secondary" @click="ideeDialog?.open()">
                        {{ isOwn ? 'Ajouter une envie' : 'Ajouter une idée' }}
                    </UiButton>
                </section>

                <UiList v-if="offered.length" title="Déjà offert">
                    <AnniversairesIdeeRow
                        v-for="idee in offered"
                        :key="idee.id"
                        :idee="idee"
                        @edit="ideeDialog?.open(idee)"
                    />
                </UiList>

                <section v-if="personne.notes">
                    <h2>Notes</h2>
                    <p class="notes">{{ personne.notes }}</p>
                </section>

                <UiButton
                    look="secondary"
                    @click="personneDialog?.open(personne)"
                >
                    Modifier la fiche
                </UiButton>

                <AnniversairesIdeeDialog
                    ref="ideeDialog"
                    :personne-id="personne.id"
                    :is-own="isOwn"
                    :refresh="refreshIdees"
                />
            </template>
        </UiPage>

        <AnniversairesPersonneDialog
            ref="personneDialog"
            :refresh="refreshAll"
            @removed="navigateTo('/anniversaires', { replace: true })"
        />
    </main>
</template>

<script setup lang="ts">
import { Gift } from '@lucide/vue'
import { describeBirthday, groupes } from '~/utils/anniversaires'
import type { Idee } from '~/utils/anniversaires.type'
import { getToday } from '~/utils/month'

const me = useMe()
const api = useApi(anniversairesURL)
const { errorMessage, send } = useRequest()

const [
    { personne, error, refresh },
    { data: idees, error: ideesError, refresh: refreshIdees },
] = await Promise.all([usePersonne(), useIdees()])

const isOwn = computed(() => personne.value?.userId === me.value?.id)
const ideas = computed(() => idees.value.filter((idee) => !idee.isOffered))
// Le plus récent en premier
const offered = computed(() =>
    idees.value
        .filter((idee) => idee.isOffered)
        .sort((a, b) => b.boughtFor! - a.boughtFor!)
)

const ideeDialog = useTemplateRef('ideeDialog')
const personneDialog = useTemplateRef('personneDialog')

// Associer la fiche à son propre compte cache aussitôt les idées des autres
const refreshAll = async () => {
    await refresh()
    if (personne.value) await refreshIdees()
}

// Relu même en cas d'échec, pour que la case reprenne sa vraie valeur
const buy = async (idee: Idee, bought: boolean) => {
    await send(() =>
        api(`idees/${idee.id}/achat`, { method: 'PUT', body: { bought } })
    )
    await refreshIdees()
}
</script>

<style scoped>
main {
    min-height: 100dvh;
}

.personne {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    text-align: center;
    overflow-wrap: anywhere;

    .linked {
        background-color: var(--color-lagoon-soft);
    }

    p {
        color: var(--color-text-soft);
    }

    .groupe {
        border-radius: var(--radius-round);
        background-color: var(--color-soft);
        padding: 6px 12px;
        font-size: var(--text-note);
        font-weight: 500;
    }
}

section {
    display: flex;
    flex-direction: column;
    gap: 12px;

    h2 {
        font-size: var(--text-tertiary-header);
    }
}

.secret {
    display: flex;
    align-items: center;
    gap: 12px;

    border-radius: var(--radius-card);
    background-color: var(--color-lagoon-soft);
    padding: 12px 16px;
    font-size: var(--text-note);

    svg {
        flex-shrink: 0;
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
