<template>
    <fieldset>
        <legend>Partager avec</legend>

        <div class="people">
            <label>
                <span class="text">
                    <strong>Personne</strong>
                    <small>Visible par toi seulement</small>
                </span>
                <input v-model="selected" type="radio" :value="null" />
            </label>
            <label v-for="compte in comptes" :key="compte.id">
                <UiAvatar :person="compte" :size="40" />
                <span class="text">
                    <strong>{{ compte.firstName }}</strong>
                    <small>
                        {{
                            compte.isLinked
                                ? 'iCloud relié'
                                : 'iCloud pas encore relié'
                        }}
                    </small>
                </span>
                <input v-model="selected" type="radio" :value="compte.id" />
            </label>
        </div>
    </fieldset>

    <UiField v-if="guest && !guest.isLinked" label="Son e-mail iCloud">
        <input v-model="email" type="email" autocomplete="off" required />
    </UiField>
</template>

<script setup lang="ts">
import type { CompteIcloud } from '~/utils/calendrier.type'

const props = defineProps<{
    comptes: CompteIcloud[]
}>()

const selected = defineModel<string | null>({ required: true })
const email = defineModel<string>('email', { required: true })

const guest = computed(() =>
    props.comptes.find(({ id }) => id === selected.value)
)
</script>

<style scoped>
fieldset {
    border: none;
    min-width: 0;

    legend {
        margin-bottom: 8px;
        font-size: var(--text-note);
        font-weight: 500;
    }
}

.people {
    border-radius: var(--radius-card);
    background-color: var(--color-card);
    padding: 4px 16px;
}

.people label {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 0;
    cursor: pointer;
}

.text {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow-wrap: anywhere;

    strong {
        font-weight: 500;
    }

    small {
        color: var(--color-text-soft);
        font-size: var(--text-note);
    }
}

input[type='radio'] {
    appearance: none;
    flex-shrink: 0;
    border: 1.75px solid var(--color-text-soft);
    border-radius: var(--radius-round);
    width: 28px;
    height: 28px;
    cursor: pointer;

    /* Icône Check de Lucide */
    &:checked {
        border-color: var(--color-lagoon);
        background: var(--color-lagoon)
            url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'/%3E%3C/svg%3E")
            no-repeat center;
    }
}
</style>
