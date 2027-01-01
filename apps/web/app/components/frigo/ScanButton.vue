<template>
    <UiButton look="secondary" @click="isOpen = true">
        <ScanBarcode :size="20" />
        Scanner un code-barres
    </UiButton>

    <!-- Hors du formulaire, qui ne peut pas en contenir un autre -->
    <Teleport to="body">
        <FrigoScanDialog
            v-model:open="isOpen"
            direct
            :known="known"
            @product="emit('product', $event)"
        />
    </Teleport>
</template>

<script setup lang="ts">
import { ScanBarcode } from '@lucide/vue'
import type { KnownIngredient } from '~/utils/courses.type'
import type { ScannedProduct } from '~/utils/frigo.type'

defineProps<{
    known: KnownIngredient[]
}>()

const emit = defineEmits<{
    product: [product: ScannedProduct]
}>()

const isOpen = ref(false)
</script>
