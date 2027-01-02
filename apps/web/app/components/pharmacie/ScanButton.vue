<template>
    <UiButton look="secondary" @click="isOpen = true">
        <ScanBarcode :size="20" />
        Scanner la boîte
    </UiButton>

    <!-- Hors du formulaire, qui ne peut pas en contenir un autre -->
    <Teleport to="body">
        <PharmacieScanDialog
            v-model:open="isOpen"
            direct
            @boite="emit('boite', $event)"
        />
    </Teleport>
</template>

<script setup lang="ts">
import { ScanBarcode } from '@lucide/vue'
import type { ScannedBoite } from '~/utils/pharmacie.type'

const emit = defineEmits<{
    boite: [boite: ScannedBoite]
}>()

const isOpen = ref(false)
</script>
