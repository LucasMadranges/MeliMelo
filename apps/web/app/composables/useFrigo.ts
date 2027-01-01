import type { Stock } from '~/utils/frigo.type'

export const frigoURL = '/api/frigo'

export const useStocks = () => {
    const api = useApi(frigoURL)

    return useAsyncData('frigo', () => api<Stock[]>(''), {
        default: () => [],
    })
}
