export const useBudgetItems = <T>(path: string) => {
    const api = useApi()

    return useAsyncData(path, () => api<T[]>(path), { default: () => [] })
}
