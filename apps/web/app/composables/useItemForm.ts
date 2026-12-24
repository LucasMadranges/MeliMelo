// État d'un formulaire d'ajout ou de modification
export const useItemForm = (
    path: string,
    onSaved: () => Promise<unknown>,
    baseURL?: string
) => {
    const api = useApi(baseURL)
    const isOpen = ref(false)
    const id = ref<number | null>(null)
    const { errorMessage, loading, send: sendRequest } = useRequest()

    const open = (itemId: number | null = null) => {
        id.value = itemId
        errorMessage.value = ''
        isOpen.value = true
    }

    const send = async (request: () => Promise<unknown>) => {
        const isSaved = await sendRequest(async () => {
            await request()
            await onSaved()
        })

        if (isSaved) isOpen.value = false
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

export type ItemForm = ReturnType<typeof useItemForm>
