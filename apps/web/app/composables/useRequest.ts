const defaultMessage = 'Enregistrement impossible, réessaie plus tard'

const getMessage = (error: unknown): string => {
    const message = (error as { data?: { message?: string | string[] } }).data
        ?.message

    return (Array.isArray(message) ? message[0] : message) ?? defaultMessage
}

// Envoi d'une demande, avec son chargement et son message d'erreur
export const useRequest = () => {
    const errorMessage = ref('')
    const loading = ref(false)

    const send = async (request: () => Promise<unknown>): Promise<boolean> => {
        loading.value = true
        errorMessage.value = ''

        try {
            await request()
            return true
        } catch (error) {
            errorMessage.value = getMessage(error)
            return false
        } finally {
            loading.value = false
        }
    }

    return { errorMessage, loading, send }
}
