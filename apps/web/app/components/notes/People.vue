<template>
    <div class="people" role="status">
        <UiAvatar
            v-for="{ id, name, photoId } in people"
            :key="id"
            :person="{ firstName: name, photoId }"
            :size="24"
        />
        <p>{{ describePeople(people) }}</p>
    </div>
</template>

<script setup lang="ts">
import { describePeople, type Person } from '~/utils/direct'

defineProps<{
    people: Person[]
}>()
</script>

<style scoped>
.people {
    display: flex;
    align-items: center;
    gap: 8px;

    p {
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }
}
</style>
