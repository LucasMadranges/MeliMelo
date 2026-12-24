<template>
    <BudgetsPage>
        <form @submit.prevent="saveDay">
            <UiField label="Mon mois commence le">
                <select v-model="day" @change="message = ''">
                    <option v-for="number in 31" :key="number" :value="number">
                        {{ number }}
                    </option>
                </select>
            </UiField>

            <p>
                Choisis la date la plus tôt à laquelle ton salaire peut arriver.
            </p>

            <template v-if="day !== parametres?.monthStartDay">
                <p>
                    Tes mois passés seront redécoupés, tes transactions ne
                    changent pas.
                </p>
                <UiButton type="submit" :disabled="loading">
                    Enregistrer
                </UiButton>
            </template>

            <p v-if="message" role="status">{{ message }}</p>
        </form>

        <section>
            <h2>Types de dépense</h2>

            <BudgetsStatus
                :is-empty="!types.length"
                empty-text="Ajoute par exemple Courses, Voiture ou Maison."
                :error="error"
            />

            <BudgetsList v-if="types.length">
                <BudgetsRow
                    v-for="type in types"
                    :key="type.id"
                    :name="type.name"
                    :color="type.color"
                    @click="openForm(type)"
                />
            </BudgetsList>
        </section>

        <UiButton @click="openForm()">Ajouter un type</UiButton>

        <BudgetsFormDialog
            :title="form.id ? 'Modifier le type' : 'Ajouter un type'"
            :form="form"
            @submit="form.save(fields)"
        >
            <UiField label="Nom">
                <input v-model="fields.name" maxlength="60" required />
            </UiField>

            <UiField label="Couleur">
                <input v-model="fields.color" type="color" />
            </UiField>
        </BudgetsFormDialog>
    </BudgetsPage>
</template>

<script setup lang="ts">
import type { BudgetType, Parametres } from '~/utils/budget.type'
import { colors } from './colors.type'

const api = useApi()
const [
    { data: parametres, refresh: refreshParametres },
    { data: types, error, refresh },
] = await Promise.all([
    useAsyncData('parametres', () => api<Parametres>('parametres')),
    useBudgetItems<BudgetType>('types'),
])

const day = ref(parametres.value?.monthStartDay ?? 1)
const loading = ref(false)
const message = ref('')

const form = useBudgetForm('types', refresh)
const fields = reactive({ name: '', color: '' })

const saveDay = async () => {
    loading.value = true
    message.value = ''

    try {
        await api('parametres', {
            method: 'PUT',
            body: { monthStartDay: day.value },
        })
        await refreshParametres()
        message.value = 'Enregistré'
    } catch {
        message.value = 'Enregistrement impossible, réessaie plus tard'
    } finally {
        loading.value = false
    }
}

const openForm = (type?: BudgetType) => {
    const used = types.value.map(({ color }) => color)

    fields.name = type?.name ?? ''
    fields.color =
        type?.color ??
        colors.find((color) => !used.includes(color)) ??
        colors[0]!
    form.open(type?.id)
}
</script>

<style scoped>
form,
section {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

form p {
    color: var(--color-text-soft);
    font-size: var(--text-note);
}
</style>
