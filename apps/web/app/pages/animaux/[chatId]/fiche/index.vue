<template>
    <AnimauxPage v-if="chat" :error="soinsError || rendezVousError">
        <UiCard>
            <h2>{{ chat.name }}</h2>
            <p class="summary">{{ summary }}</p>
        </UiCard>

        <UiList v-if="upcoming.length" title="À venir">
            <AnimauxRow
                v-for="item in upcoming"
                :key="item.key"
                :icon="item.icon"
                :name="item.name"
                :details="[item.details]"
                :info="item.isLate ? 'En retard' : item.info"
                :late="item.isLate"
                :href="item.href"
            />
        </UiList>

        <section>
            <h3>Identité</h3>
            <UiCard>
                <dl>
                    <div v-for="{ label, value } in identity" :key="label">
                        <dt>{{ label }}</dt>
                        <dd>{{ value }}</dd>
                    </div>
                </dl>
            </UiCard>
        </section>

        <UiButton @click="dialog?.open(chat)">Modifier la fiche</UiButton>

        <AnimauxChatDialog ref="dialog" />
    </AnimauxPage>
</template>

<script setup lang="ts">
import { Stethoscope } from '@lucide/vue'
import { soinKinds } from '~/components/animaux/soins.type'
import type { Pesee, RendezVous, Soin } from '~/utils/animaux.type'

// Les autres sont dans Soins et Rendez-vous
const MAX_UPCOMING = 4

const today = getToday()
const dialog = useTemplateRef('dialog')
const [
    chat,
    { data: pesees },
    { data: soins, error: soinsError },
    { data: rendezVous, error: rendezVousError },
] = await Promise.all([
    useChat(),
    useChatItems<Pesee>('pesees'),
    useChatItems<Soin>('soins'),
    useChatItems<RendezVous>('rendez-vous'),
])

const summary = computed(() => {
    const age = formatCatAge(chat.value!.birthDate, today)
    const weight = pesees.value[0]?.weight

    return weight ? `${age}, ${formatWeight(weight)}` : age
})

const upcoming = computed(() => {
    const path = `/animaux/${chat.value!.id}`

    return [
        ...soins.value
            .filter(({ done }) => !done)
            .map(({ id, kind, name, date }) => ({
                key: `soin-${id}`,
                icon: soinKinds[kind].icon,
                name,
                date,
                details: `${date < today ? 'Depuis le' : 'Le'} ${formatDateNear(date, today)}`,
                href: `${path}/soins`,
            })),
        ...rendezVous.value
            .filter(({ date }) => date >= today)
            .map(({ id, reason, date, time }) => ({
                key: `rendez-vous-${id}`,
                icon: Stethoscope,
                name: reason,
                date,
                details: `Le ${formatDateNear(date, today)} à ${formatTime(time)}`,
                href: `${path}/rendez-vous`,
            })),
    ]
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, MAX_UPCOMING)
        .map((item) => ({
            ...item,
            isLate: item.date < today,
            info: formatCountdown(item.date, today),
        }))
})

const identity = computed(() => {
    const { birthDate, sex, sterilized, breed, chip, vet } = chat.value!
    const sexLabel = sex === 'femelle' ? 'Femelle' : 'Mâle'
    const sterilizedLabel = sex === 'femelle' ? 'stérilisée' : 'stérilisé'

    return [
        { label: 'Date de naissance', value: formatFullDate(birthDate) },
        {
            label: 'Sexe',
            value: `${sexLabel}, ${sterilized ? '' : 'non '}${sterilizedLabel}`,
        },
        { label: 'Race', value: breed },
        { label: 'Puce', value: chip },
        { label: 'Vétérinaire', value: vet },
    ].filter(({ value }) => value)
})
</script>

<style scoped>
h2 {
    font-size: var(--text-primary-header);
    font-weight: 700;
    overflow-wrap: anywhere;
}

.summary {
    margin-top: -8px;
    color: var(--color-text-soft);
}

section {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

dl {
    display: flex;
    flex-direction: column;
    gap: 16px;

    div {
        display: flex;
        justify-content: space-between;
        gap: 16px;
    }

    dt {
        flex-shrink: 0;
        color: var(--color-text-soft);
    }

    dd {
        min-width: 0;
        font-weight: 500;
        overflow-wrap: anywhere;
        text-align: right;
    }
}
</style>
