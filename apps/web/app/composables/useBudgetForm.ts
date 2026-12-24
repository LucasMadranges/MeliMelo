const defaultMessage = 'Enregistrement impossible, réessaie plus tard'

const getMessage = (error: unknown): string => {
    const message = (error as { data?: { message?: string | string[] } }).data
        ?.message

    return (Array.isArray(message) ? message[0] : message) ?? defaultMessage
}

// État d'un formulaire d'ajout ou de modification
export const useBudgetForm = (
    path: string,
    onSaved: () => Promise<unknown>
) => {
    const api = useApi()
    const isOpen = ref(false)
    const id = ref<number | null>(null)
    const errorMessage = ref('')
    const loading = ref(false)

    const open = (itemId: number | null = null) => {
        id.value = itemId
        errorMessage.value = ''
        isOpen.value = true
    }

    const send = async (request: () => Promise<unknown>) => {
        loading.value = true
        errorMessage.value = ''

        try {
            await request()
            await onSaved()
            isOpen.value = false
        } catch (error) {
            errorMessage.value = getMessage(error)
        } finally {
            loading.value = false
        }
    }

    const save = (body: object) =>
        send(() =>
            id.value === null
                ? api(path, { method: 'POST', body })
                : api(`${path}/${id.value}`, { method: 'PUT', body })
        )

    const remove = () =>
        send(() => api(`${path}/${id.value}`, { method: 'DELETE' }))

    return reactive({
        isOpen,
        id,
        errorMessage,
        loading,
        open,
        save,
        remove,
    })
}

export type BudgetForm = ReturnType<typeof useBudgetForm>
