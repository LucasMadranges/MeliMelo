<template>
    <main>
        <UiHeader title="Anniversaires">
            <template #left>
                <UiLink href="/" aria-label="Accueil">
                    <House :size="20" />
                </UiLink>
            </template>
        </UiHeader>

        <UiPage :error="error">
            <div v-if="!personnes.length && !error" class="empty">
                <span class="icon"><Cake :size="56" /></span>
                <h2>Aucun anniversaire</h2>
                <p>
                    Ajoute tes proches pour ne plus oublier leur jour, et note
                    tes idées cadeaux.
                </p>
                <UiButton @click="dialog?.open()">
                    Ajouter une personne
                </UiButton>
            </div>

            <template v-else-if="!error">
                <button type="button" class="add" @click="dialog?.open()">
                    <Plus :size="20" />
                    Ajouter une personne
                </button>

                <UiFilters
                    v-model="filter"
                    label="Choisir un groupe"
                    :options="filters"
                />

                <UiList
                    v-if="groups.today.length"
                    class="today"
                    title="Aujourd'hui"
                >
                    <AnniversairesPersonneRow
                        v-for="personne in groups.today"
                        :key="personne.id"
                        :personne="personne"
                        :details="
                            describeToday(personne).replace(` aujourd'hui`, '')
                        "
                    >
                        <Cake :size="24" />
                    </AnniversairesPersonneRow>
                </UiList>

                <UiList
                    v-for="group in groups.months"
                    :key="group.month"
                    :title="group.label"
                >
                    <AnniversairesPersonneRow
                        v-for="personne in group.personnes"
                        :key="personne.id"
                        :personne="personne"
                        :details="describeDate(personne)"
                    >
                        <span class="wait">
                            {{ formatWait(personne.next, today) }}
                        </span>
                    </AnniversairesPersonneRow>
                </UiList>

                <p v-if="!groups.today.length && !groups.months.length">
                    Personne dans ce groupe.
                </p>
            </template>
        </UiPage>

        <AnniversairesPersonneDialog ref="dialog" :refresh="refresh" />
    </main>
</template>

<script setup lang="ts">
import { Cake, House, Plus } from '@lucide/vue'
import {
    describeDate,
    describeToday,
    formatWait,
    groupes,
    groupPersonnes,
} from '~/utils/anniversaires'
import type { Groupe } from '~/utils/anniversaires.type'
import { getToday } from '~/utils/month'

const filters: { value: Groupe | 'tous'; label: string }[] = [
    { value: 'tous', label: 'Tous' },
    ...(Object.keys(groupes) as Groupe[]).map((value) => ({
        value,
        label: groupes[value],
    })),
]

const { data: personnes, error, refresh } = await usePersonnes()

const today = getToday()
const filter = ref<Groupe | 'tous'>('tous')
const groups = computed(() =>
    groupPersonnes(personnes.value, filter.value, today)
)
const dialog = useTemplateRef('dialog')
</script>

<style scoped>
main {
    min-height: 100dvh;
}

.add {
    display: flex;
    align-items: center;
    gap: 12px;

    border: 1px solid var(--color-border);
    border-radius: var(--radius-field);
    background-color: var(--color-card);
    padding: 16px;
    min-height: 56px;
    color: var(--color-text-soft);
    text-align: left;
    cursor: pointer;
}

.today :deep(.rows) {
    background-color: var(--color-amber-soft);

    .avatar {
        background-color: var(--color-card);
    }
}

.wait {
    flex-shrink: 0;
    font-size: var(--text-note);
    font-weight: 500;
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
