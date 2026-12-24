<template>
    <div class="transactions">
        <UiMonthPicker v-model="month" />

        <BudgetsSection
            title="Transactions"
            level="h2"
            empty-text="Aucune transaction ce mois-ci."
            :is-empty="!transactions.length"
            :error="error"
            @add="openForm()"
        >
            <div v-for="group in groups" :key="group.date" class="day">
                <h3>{{ formatDate(group.date) }}</h3>

                <BudgetsRow
                    v-for="transaction in group.items"
                    :key="transaction.id"
                    :name="transaction.name"
                    :amount="getAmount(transaction)"
                    :color="getType(transaction.typeId)?.color"
                    @click="openForm(transaction)"
                >
                    <span class="details">
                        {{ getLabel(transaction) }}
                        <template v-if="transaction.recurring">
                            <Repeat :size="14" aria-hidden="true" />
                            Automatique
                        </template>
                    </span>
                </BudgetsRow>
            </div>

            <BudgetsFormDialog
                :title="
                    form.id
                        ? 'Modifier la transaction'
                        : 'Ajouter une transaction'
                "
                :form="form"
                @submit="save"
            >
                <UiField label="Sorte">
                    <select v-model="fields.kind">
                        <option value="depense">Dépense</option>
                        <option value="revenu">Revenu</option>
                        <option value="epargne">Épargne</option>
                    </select>
                </UiField>

                <UiField :label="fields.kind === 'depense' ? 'Magasin' : 'Nom'">
                    <input v-model="fields.name" maxlength="60" required />
                </UiField>

                <template v-if="fields.kind === 'depense'">
                    <UiField v-if="types.length" label="Type">
                        <select v-model="fields.typeId" required>
                            <option
                                v-for="type in types"
                                :key="type.id"
                                :value="type.id"
                            >
                                {{ type.name }}
                            </option>
                        </select>
                    </UiField>
                    <BudgetsNoTypes v-else />
                </template>

                <UiField v-if="fields.kind === 'epargne'" label="Épargne">
                    <select v-model="fields.epargneId" required>
                        <option
                            v-for="epargne in epargnes"
                            :key="epargne.id"
                            :value="epargne.id"
                        >
                            {{ epargne.name }}
                        </option>
                    </select>
                </UiField>

                <UiField label="Montant (€)">
                    <input
                        v-model="fields.amount"
                        inputmode="decimal"
                        required
                    />
                </UiField>

                <UiField label="Date">
                    <input v-model="fields.date" type="date" required />
                </UiField>
            </BudgetsFormDialog>
        </BudgetsSection>
    </div>
</template>

<script setup lang="ts">
import { Repeat } from '@lucide/vue'
import type {
    BudgetType,
    Epargne,
    Parametres,
    Transaction,
    TransactionKind,
} from '~/utils/budget.type'

const api = useApi()
const { data: parametres } = await useAsyncData('parametres', () =>
    api<Parametres>('parametres')
)
const month = ref(parametres.value?.currentMonth ?? getToday().slice(0, 7))

const [
    { data: transactions, error, refresh },
    { data: types },
    { data: epargnes },
] = await Promise.all([
    useAsyncData(
        'transactions',
        () =>
            api<Transaction[]>('transactions', {
                query: { mois: month.value },
            }),
        { default: () => [], watch: [month] }
    ),
    useBudgetItems<BudgetType>('types'),
    useBudgetItems<Epargne>('epargnes'),
])

const form = useBudgetForm('transactions', refresh)
const fields = reactive({
    kind: 'depense' as TransactionKind,
    name: '',
    amount: '',
    date: '',
    typeId: null as number | null,
    epargneId: null as number | null,
})

const groups = computed(() => {
    const dates = [...new Set(transactions.value.map(({ date }) => date))]

    return dates.map((date) => ({
        date,
        items: transactions.value.filter((item) => item.date === date),
    }))
})

const getType = (id: number | null) =>
    types.value.find((type) => type.id === id)

const getAmount = ({ kind, amount }: Transaction) =>
    kind === 'revenu' ? `+${formatAmount(amount)}` : formatAmount(-amount)

const getLabel = ({ kind, typeId, epargneId }: Transaction) => {
    if (kind === 'revenu') return 'Revenu'
    if (kind === 'depense') return getType(typeId)?.name

    const epargne = epargnes.value.find(({ id }) => id === epargneId)

    return epargne ? `Épargne ${epargne.name}` : 'Épargne'
}

const openForm = (transaction?: Transaction) => {
    fields.kind = transaction?.kind ?? 'depense'
    fields.name = transaction?.name ?? ''
    fields.amount = transaction ? amountToInput(transaction.amount) : ''
    fields.date = transaction?.date ?? getToday()
    fields.typeId = transaction?.typeId ?? null
    fields.epargneId = transaction?.epargneId ?? null
    form.open(transaction?.id)
}

const save = () => form.save({ ...fields, amount: parseAmount(fields.amount) })
</script>

<style scoped>
.transactions {
    display: flex;
    flex-direction: column;
    gap: 18px;

    .day {
        display: flex;
        flex-direction: column;
        gap: 8px;

        h3 {
            font-size: var(--text-normal);
        }
    }

    .details {
        display: flex;
        align-items: center;
        gap: 6px;
    }
}
</style>
