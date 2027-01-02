<template>
    <main>
        <UiHeader title="Calendrier">
            <template #left>
                <UiLink href="/" aria-label="Accueil">
                    <House :size="20" />
                </UiLink>
            </template>
            <template #right>
                <button
                    type="button"
                    class="settings"
                    aria-label="Calendriers affichés"
                    @click="reglagesDialog?.open()"
                >
                    <Settings :size="20" />
                </button>
            </template>
        </UiHeader>

        <UiPage :error="error">
            <CalendrierNotice
                v-if="page.icloud === 'absent'"
                :icon="Cloud"
                title="Relie ton calendrier iCloud"
                text="Tes événements s'afficheront ici, et ceux que tu ajoutes iront sur ton iPhone."
            >
                <UiButton @click="icloudDialog?.open()">
                    Connecter iCloud
                </UiButton>
            </CalendrierNotice>
            <CalendrierNotice
                v-else-if="page.icloud === 'refuse'"
                :icon="CloudOff"
                title="Reconnecte ton compte iCloud"
                text="Ton mot de passe pour application ne marche plus. Crées-en un nouveau pour retrouver tes événements."
            >
                <UiButton @click="icloudDialog?.open()">
                    Reconnecter iCloud
                </UiButton>
            </CalendrierNotice>
            <CalendrierNotice
                v-else-if="page.icloud === 'indisponible'"
                :icon="CloudOff"
                title="iCloud ne répond pas"
                text="Seuls les anniversaires, rendez-vous des chats et repas s'affichent. L'app réessaie toute seule."
            />

            <UiPeriodPicker
                class="picker"
                :title="formatMonth(month)"
                previous-label="Mois précédent"
                next-label="Mois suivant"
                @previous="changeMonth(-1)"
                @next="changeMonth(1)"
            />

            <CalendrierMonth
                :month="month"
                :days="days"
                :today="today"
                :selected="selected"
                :items="items"
                :colors="colors"
                @select="select"
            />

            <UiList v-if="dayItems.length" :title="formatDayTitle(selected)">
                <CalendrierDayRow
                    v-for="(item, index) in dayItems"
                    :key="index"
                    :item="item"
                    :day="selected"
                    :calendrier="getCalendrier(item)"
                    @click="
                        item.type === 'evenement' &&
                        evenementPanel?.open(item.evenement)
                    "
                />
            </UiList>
            <section v-else class="empty">
                <h3>{{ formatDayTitle(selected) }}</h3>
                <p>
                    {{
                        ['idle', 'pending'].includes(status)
                            ? 'Chargement…'
                            : 'Rien de prévu ce jour-là.'
                    }}
                </p>
            </section>

            <UiButton
                v-if="canAdd"
                @click="evenementDialog?.open({ start: selected })"
            >
                Ajouter un événement
            </UiButton>
        </UiPage>

        <CalendrierEvenementPanel
            ref="evenementPanel"
            :calendriers="page.calendriers"
            @edit="evenementDialog?.open($event)"
        />
        <CalendrierEvenementDialog
            ref="evenementDialog"
            :calendriers="page.calendriers"
            @saved="showDay"
            @changed="showChanged"
        />
        <CalendrierReglagesDialog
            ref="reglagesDialog"
            :reglages="reglages"
            :error="reglagesError"
            :refresh="refreshReglages"
            @saved="refresh()"
            @open-partage="partageDialog?.open($event)"
            @open-nouveau="nouveauDialog?.open()"
            @open-icloud="icloudDialog?.open()"
        />
        <CalendrierIcloudDialog ref="icloudDialog" @linked="refreshAll" />
        <CalendrierNouveauDialog
            ref="nouveauDialog"
            :comptes="reglages?.comptes ?? []"
            @saved="refreshAll"
        />
        <CalendrierPartageDialog
            ref="partageDialog"
            :comptes="reglages?.comptes ?? []"
            @saved="refreshAll"
        />
    </main>
</template>

<script setup lang="ts">
import { Cloud, CloudOff, House, Settings } from '@lucide/vue'
import { formatDayTitle, groupByDay } from '~/utils/calendrier'
import type { DayItem } from '~/utils/calendrier.type'

// Jour demandé par l'accueil
const asked = String(useRoute().query.jour)
const askedDay = isDate(asked) ? asked : undefined

const { page, error, status, refresh, today, month, days } =
    useCalendrier(askedDay)
const {
    data: reglages,
    error: reglagesError,
    refresh: refreshReglages,
} = useReglages()

const selected = ref(askedDay ?? today.value)
const evenementPanel = useTemplateRef('evenementPanel')
const evenementDialog = useTemplateRef('evenementDialog')
const reglagesDialog = useTemplateRef('reglagesDialog')
const icloudDialog = useTemplateRef('icloudDialog')
const nouveauDialog = useTemplateRef('nouveauDialog')
const partageDialog = useTemplateRef('partageDialog')

const items = computed(() =>
    groupByDay(page.value.evenements, page.value.autres, days.value)
)
const dayItems = computed(() => items.value.get(selected.value) ?? [])
const colors = computed(
    () => new Map(page.value.calendriers.map(({ id, color }) => [id, color]))
)
const canAdd = computed(
    () =>
        page.value.icloud === 'ok' &&
        page.value.calendriers.some(
            ({ isShown, isReadOnly }) => isShown && !isReadOnly
        )
)

const getCalendrier = (item: DayItem) =>
    item.type === 'evenement'
        ? page.value.calendriers.find(
              ({ id }) => id === item.evenement.calendrierId
          )
        : undefined

const select = (day: string) => {
    selected.value = day
    month.value = day.slice(0, 7)
}

const changeMonth = (offset: number) => {
    const next = shiftMonth(month.value, offset)

    select(today.value.startsWith(next) ? today.value : `${next}-01`)
}

const refreshAll = () => Promise.all([refresh(), refreshReglages()])

// Après un ajout ou une modification, ouvre le jour de l'événement
const showDay = (start: string | null) => {
    if (start) select(start)

    return refresh()
}

const showChanged = async (url: string) => {
    await refresh()
    const evenement = page.value.evenements.find((item) => item.url === url)
    if (!evenement) return

    select(evenement.start)
    evenementPanel.value?.open(evenement)
}
</script>

<style scoped>
main {
    min-height: 100dvh;
}

.settings {
    display: flex;
    border: none;
    border-radius: var(--radius-round);
    background-color: var(--color-card);
    padding: 12px;
    cursor: pointer;
}

main .picker :deep(h2) {
    font-size: var(--text-secondary-header);
}

main .picker :deep(button) {
    border-radius: var(--radius-round);
    background-color: var(--color-card);
    margin: 0;
}

.empty {
    display: flex;
    flex-direction: column;
    gap: 8px;

    p {
        color: var(--color-text-soft);
    }
}
</style>
