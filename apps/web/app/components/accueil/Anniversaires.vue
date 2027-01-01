<template>
    <UiList v-if="soon.length">
        <AnniversairesPersonneRow
            v-for="personne in soon"
            :key="personne.id"
            :personne="personne"
            :details="describeSoon(personne, today)"
        >
            <Cake v-if="personne.next === today" :size="24" />
            <ChevronRight v-else class="soft" :size="20" />
        </AnniversairesPersonneRow>
    </UiList>
</template>

<script setup lang="ts">
import { Cake, ChevronRight } from '@lucide/vue'
import { describeSoon, getSoon } from '~/utils/anniversaires'
import { getToday } from '~/utils/month'

// Sans réponse, l'accueil s'affiche simplement sans ce bloc
const { data: personnes } = await usePersonnes()
const today = getToday()
const soon = computed(() => getSoon(personnes.value, today))
</script>

<style scoped>
.soft {
    color: var(--color-text-soft);
}
</style>
