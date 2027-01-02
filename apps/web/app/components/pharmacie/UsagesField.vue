<template>
    <fieldset>
        <legend>À quoi il sert</legend>

        <div class="choices">
            <label v-for="(label, usage) in usages" :key="usage">
                <input v-model="selected" type="checkbox" :value="usage" />
                <span>{{ label }}</span>
            </label>
        </div>
    </fieldset>
</template>

<script setup lang="ts">
import { usages } from '~/utils/pharmacie'
import type { Usage } from '~/utils/pharmacie.type'

// Un médicament peut servir à plusieurs choses
const selected = defineModel<Usage[]>({ required: true })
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

    .choices {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
    }

    label {
        position: relative;
        cursor: pointer;
    }

    input {
        position: absolute;
        inset: 0;
        opacity: 0;
        cursor: pointer;
    }

    span {
        display: flex;
        align-items: center;

        border-radius: var(--radius-round);
        background-color: var(--color-card);
        padding: 8px 16px;
        min-height: 44px;
        font-size: var(--text-note);
        font-weight: 500;
    }

    input:checked + span {
        background-color: var(--color-black);
        color: white;
    }

    input:focus-visible + span {
        outline: 2px solid var(--color-lagoon);
        outline-offset: 2px;
    }
}
</style>
