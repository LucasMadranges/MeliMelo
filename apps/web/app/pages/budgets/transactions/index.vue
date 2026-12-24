<template>
    <BudgetsPage :period="suivi?.period" @change-month="changeMonth">
        <UiButton @click="openForm()">Ajouter une transaction</UiButton>

        <BudgetsStatus
            :is-empty="!transactions.length"
            empty-text="Aucune transaction ce mois-ci."
            :error="error || suiviError"
        />

        <BudgetsList
            v-for="group in groups"
            :key="group.label"
            :title="group.label"
        >
            <BudgetsRow
                v-for="transaction in group.items"
                :key="transaction.id"
                :name="transaction.name"
                :amount="getAmount(transaction)"
                :color="getColor(transaction)"
                :positive="transaction.kind === 'revenu'"
                @click="openForm(transaction)"
            >
                <span>
                    <template v-if="group.showDate">
                        {{ formatShortDate(transaction.date) }},
                    </template>
                    {{ getLabel(transaction) }}
                </span>
                <Repeat
                    v-if="transaction.recurring"
                    :size="14"
                    role="img"
                    aria-label="Automatique"
                />
            </BudgetsRow>
        </BudgetsList>

        <BudgetsFormDialog
            :title="
                form.id ? 'Modifier la transaction' : 'Ajouter une transaction'
            "
            :form="form"
            @submit="save"
        >
            <UiChoices
                v-model="fields.kind"
                label="Sorte"
                :options="kinds"
                fill
            />

            <UiField :label="fields.kind === 'depense' ? 'Magasin' : 'Nom'">
                <input v-model="fields.name" maxlength="60" required />
            </UiField>

            <template v-if="fields.kind === 'depense'">
                <UiChoices
                    v-if="types.length"
                    v-model="fields.typeId"
                    label="Type"
                    :options="typeOptions"
                />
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
                <input v-model="fields.amount" inputmode="decimal" required />
            </UiField>

            <UiField label="Date">
                <input v-model="fields.date" type="date" required />
            </UiField>
        </BudgetsFormDialog>
    </BudgetsPage>
</template>

<script setup lang="ts">
import { Repeat } from '@lucide/vue'
import type {
    BudgetType,
    Epargne,
    Transaction,
    TransactionKind,
} from '~/utils/budget.type'

const kinds: { value: TransactionKind; label: string }[] = [
    { value: 'depense', label: 'Dépense' },
    { value: 'revenu', label: 'Revenu' },
    { value: 'epargne', label: 'Épargne' },
]

const api = useApi()
const { suivi: suiviRequest, changeMonth } = useSuivi()
const { data: suivi, error: suiviError } = await suiviRequest
const month = computed(
    () => suivi.value?.period.month ?? getToday().slice(0, 7)
)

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

const groups = computed(() =>
    groupByMoment(transactions.value, month.value, getToday())
)

const typeOptions = computed(() =>
    types.value.map(({ id, name }) => ({ value: id, label: name }))
)

const getType = (id: number | null) =>
    types.value.find((type) => type.id === id)

const getAmount = ({ kind, amount }: Transaction) =>
    kind === 'revenu' ? `+${formatAmount(amount)}` : formatAmount(-amount)

const getColor = ({ kind, typeId }: Transaction) =>
    kind === 'revenu' ? 'var(--color-positive)' : getType(typeId)?.color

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
