<template>
    <AccueilBloc v-if="notes.length" title="Mes dernières notes" path="/notes">
        <NotesRow
            v-for="note in notes"
            :key="note.id"
            :name="getTitle(note)"
            :icon="note.icon"
            :details="describeRecent(note.editedAt, now)"
            :href="`/notes/${note.id}`"
        >
            <component
                :is="note.isPrivate ? Lock : Users"
                :size="20"
                :aria-label="getSpaceName(note)"
            />
        </NotesRow>
    </AccueilBloc>
</template>

<script setup lang="ts">
import { Lock, Users } from '@lucide/vue'
import { describeRecent, getSpaceName, getTitle } from '~/utils/notes'

// Sans réponse, l'accueil s'affiche simplement sans ce bloc
const { notes, now } = useRecentNotes()
</script>
