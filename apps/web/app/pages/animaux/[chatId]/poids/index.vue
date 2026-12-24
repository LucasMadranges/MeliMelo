<template>
    <AnimauxPage v-if="chat" :error="error">
        <UiCard v-if="pesees[0]">
            <div class="current">
                <div>
                    <strong>{{ formatWeight(pesees[0].weight) }}</strong>
                    <p>{{ describe(pesees[0], ', à ') }}</p>
                </div>

                <p v-if="chat.idealWeight" class="ideal">
                    <b>{{ formatWeight(chat.idealWeight) }}</b>
                    idéal adulte
                </p>
            </div>

            <AnimauxWeightChart :chat="chat" :pesees="pesees" />
        </UiCard>
        <p v-else-if="!error">
            Ajoute une première pesée pour voir la courbe de {{ chat.name }}.
        </p>

        <UiList v-if="pesees.length" title="Pesées">
            <BudgetsRow
                v-for="pesee in pesees"
                :key="pesee.id"
                :name="`Le ${formatDateNear(pesee.date, today)}`"
                :amount="formatWeight(pesee.weight)"
                @click="openForm(pesee)"
            >
                {{ formatCatAge(chat.birthDate, pesee.date) }}
            </BudgetsRow>
        </UiList>

        <UiButton @click="openForm()">Ajouter une pesée</UiButton>

        <UiFormDialog
            :title="form.id ? 'Modifier la pesée' : 'Ajouter une pesée'"
            :form="form"
            @submit="save"
        >
            <UiField label="Poids (kg)">
                <input v-model="fields.weight" inputmode="decimal" required />
            </UiField>

            <UiField label="Date">
                <input
                    v-model="fields.date"
                    type="date"
                    :min="chat.birthDate"
                    :max="today"
                    required
                />
            </UiField>
        </UiFormDialog>
    </AnimauxPage>
</template>

<script setup lang="ts">
import type { Pesee } from '~/utils/animaux.type'

const today = getToday()
const [chat, { data: pesees, error, refresh }] = await Promise.all([
    useChat(),
    useChatItems<Pesee>('pesees'),
])

const form = useChatItemForm('pesees', refresh)
const fields = reactive({ weight: '', date: today })

const describe = ({ date }: Pesee, separator: string) => {
    const age = formatCatAge(chat.value!.birthDate, date).toLowerCase()

    return `Le ${formatDateNear(date, today)}${separator}${age}`
}

const openForm = (pesee?: Pesee) => {
    fields.weight = pesee ? weightToInput(pesee.weight) : ''
    fields.date = pesee?.date ?? today
    form.open(pesee?.id)
}

const save = () =>
    form.save({ date: fields.date, weight: parseWeight(fields.weight) })
</script>

<style scoped>
.current {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;

    strong {
        font-family: var(--font-montserrat);
        font-size: var(--text-primary-header);
        line-height: 1.3;
    }

    p {
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }

    .ideal {
        text-align: right;

        b {
            display: block;
            color: var(--color-black);
            font-size: var(--text-normal);
            font-weight: 500;
        }
    }
}
</style>
