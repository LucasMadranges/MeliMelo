<template>
    <fieldset>
        <legend>Couleur</legend>

        <div class="colors">
            <label v-for="(color, value) in carteColors" :key="value">
                <input
                    v-model="selected"
                    type="radio"
                    :name="name"
                    :value="value"
                    :aria-label="color.label"
                />
                <span :style="{ backgroundColor: color.background }"></span>
            </label>
        </div>
    </fieldset>
</template>

<script setup lang="ts">
import { carteColors } from '~/utils/fidelite'
import type { CarteColor } from '~/utils/fidelite.type'

const selected = defineModel<CarteColor>({ required: true })
const name = useId()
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

    .colors {
        display: grid;
        grid-template-columns: repeat(8, minmax(0, 36px));
        justify-content: space-between;
        gap: 4px;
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
        display: block;
        border-radius: var(--radius-round);
        aspect-ratio: 1;
    }

    input:checked + span {
        box-shadow:
            inset 0 0 0 3px var(--color-background),
            0 0 0 2px var(--color-black);
    }

    input:focus-visible + span {
        outline: 2px solid var(--color-lagoon);
        outline-offset: 4px;
    }
}
</style>
