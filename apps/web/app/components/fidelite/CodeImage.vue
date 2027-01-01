<template>
    <img v-if="image" :src="image" :alt="describeCode(format)" />
    <span v-else-if="isLoaded" role="alert">
        Ce code ne peut pas être affiché, donne le numéro.
    </span>
</template>

<script setup lang="ts">
import { drawCode } from '~/utils/barcode'
import { describeCode } from '~/utils/fidelite'
import type { CarteFormat } from '~/utils/fidelite.type'

const props = defineProps<{
    code: string
    format: CarteFormat
}>()

const image = ref<string | null>(null)
const isLoaded = ref(false)

const draw = async () => {
    const { code, format } = props
    const drawn = await drawCode({ code, format })

    // La carte a changé pendant le dessin
    if (code !== props.code || format !== props.format) return

    image.value = drawn
    isLoaded.value = true
}

// Dessiné sur le téléphone, jamais sur le serveur
onMounted(draw)
watch(() => [props.code, props.format], draw)
</script>

<style scoped>
img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
}

span {
    color: var(--color-error);
    font-size: var(--text-note);
}
</style>
