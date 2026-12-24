import type { Suivi } from '~/utils/budget.type'

// Le mois choisi est gardé d'une page du Budget à l'autre
export const useSuivi = () => {
    const api = useApi()
    const month = useState<string | undefined>('budget-month')
    const date = useState<string | undefined>('budget-date')

    const changeMonth = (value: string) => {
        month.value = value
        date.value = undefined
    }

    const suivi = useAsyncData(
        'suivi',
        () =>
            api<Suivi>('suivi', {
                query: { mois: month.value, date: date.value },
            }),
        { watch: [month, date] }
    )

    return { suivi, month, date, changeMonth }
}
