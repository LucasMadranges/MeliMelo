const MAX_AGE = 12 * 60 * 60 * 1000

// Heure actuelle, remise à jour quatre fois par seconde
export const useNow = () => {
    const now = ref(Date.now())
    const update = () => {
        now.value = Date.now()
    }
    let timer: ReturnType<typeof setInterval>

    onMounted(() => {
        timer = setInterval(update, 250)
        document.addEventListener('visibilitychange', update)
    })
    onUnmounted(() => {
        clearInterval(timer)
        document.removeEventListener('visibilitychange', update)
    })

    return now
}

// Effort en cours, gardé sur le téléphone si la page est rechargée
export const useStoredEffort = <T extends { startedAt: number }>(
    name: string,
    start: () => T
) => {
    // Une personne ne reprend jamais l'effort d'une autre
    const key = `effort-${useMe().value?.id}-${name}`
    const effort = shallowRef<T | null>(null)

    onMounted(() => {
        const stored = JSON.parse(
            localStorage.getItem(key) ?? 'null'
        ) as T | null
        const isRecent = stored && Date.now() - stored.startedAt < MAX_AGE

        effort.value = isRecent ? stored : start()
    })

    watch(effort, (value) => {
        if (value) localStorage.setItem(key, JSON.stringify(value))
    })

    return { effort, forget: () => localStorage.removeItem(key) }
}

// Garde l'écran allumé, si le navigateur le permet (HTTPS)
export const useWakeLock = () => {
    let lock: WakeLockSentinel | undefined
    let isActive = true

    const request = async () => {
        if (document.visibilityState !== 'visible') return

        try {
            const sentinel = await navigator.wakeLock?.request('screen')

            if (isActive) lock = sentinel
            else await sentinel?.release()
        } catch {
            // Refusé, par exemple quand la batterie est faible
        }
    }

    onMounted(() => {
        void request()
        document.addEventListener('visibilitychange', request)
    })
    onUnmounted(() => {
        isActive = false
        void lock?.release()
        document.removeEventListener('visibilitychange', request)
    })
}
