import type { Chat } from '~/utils/animaux.type'

const baseURL = '/api/animaux'

export const useChats = () => {
    const api = useApi(baseURL)

    return useAsyncData('chats', () => api<Chat[]>('chats'), {
        default: () => [],
    })
}

// Chat de la page ouverte, vide juste après sa suppression
export const useChat = async () => {
    const id = Number(useRoute().params.chatId)
    const { data: chats, error } = await useChats()

    if (!error.value && !chats.value.some((chat) => chat.id === id)) {
        throw createError({ statusCode: 404, fatal: true })
    }

    return computed(() => chats.value.find((chat) => chat.id === id))
}

// Pesées, soins, rendez-vous ou produits du chat de la page ouverte
export const useChatItems = <T>(name: string) => {
    const api = useApi(baseURL)
    const path = `chats/${useRoute().params.chatId as string}/${name}`

    return useAsyncData(path, () => api<T[]>(path), { default: () => [] })
}

export const useChatItemForm = (
    name: string,
    onSaved: () => Promise<unknown>
) =>
    useItemForm(
        `chats/${useRoute().params.chatId as string}/${name}`,
        onSaved,
        baseURL
    )
