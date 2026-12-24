<template>
    <div class="parametres">
        <h1>Paramètres</h1>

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
                <button type="submit" :disabled="loading">Enregistrer</button>
            </template>

            <p v-if="message" role="status">{{ message }}</p>
        </form>

        <BudgetsSection
            title="Types de dépense"
            level="h2"
            empty-text="Ajoute par exemple Courses, Voiture ou Maison."
            :is-empty="!types.length"
            :error="error"
            @add="openForm()"
        >
            <BudgetsRow
                v-for="type in types"
                :key="type.id"
                :name="type.name"
                :color="type.color"
                @click="openForm(type)"
            />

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
        </BudgetsSection>
    </div>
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
.parametres {
    display: flex;
    flex-direction: column;
    gap: 24px;

    form {
        display: flex;
        flex-direction: column;
        gap: 12px;

        p {
            font-size: var(--text-note);
        }

        button {
            border: none;
            border-radius: 100px;
            background-color: var(--color-black);
            color: white;
            padding: 14px;
            font-family: var(--font-family);
            font-size: var(--text-normal);
            cursor: pointer;
        }
    }
}
</style>
