// Hauteur cachée par le clavier du téléphone, pour poser une barre juste au-dessus
export const useKeyboardOffset = () => {
    const offset = ref(0)

    const update = () => {
        const { height, offsetTop } = window.visualViewport!
        offset.value = Math.max(0, window.innerHeight - height - offsetTop)
    }

    onMounted(() => {
        window.visualViewport?.addEventListener('resize', update)
        window.visualViewport?.addEventListener('scroll', update)
    })
    onUnmounted(() => {
        window.visualViewport?.removeEventListener('resize', update)
        window.visualViewport?.removeEventListener('scroll', update)
    })

    return offset
}
