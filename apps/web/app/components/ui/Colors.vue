<template>
    <fieldset :style="{ '--count': colors.length }">
        <legend>Couleur</legend>

        <div class="colors">
            <label v-for="color in colors" :key="color.value">
                <input
                    v-model="selected"
                    type="radio"
                    :name="name"
                    :value="color.value"
                    :aria-label="color.label"
                />
                <span :style="{ backgroundColor: color.background }"></span>
            </label>
        </div>
    </fieldset>
</template>

<script setup lang="ts" generic="T extends string">
defineProps<{
    colors: { value: T; label: string; background: string }[]
}>()

const selected = defineModel<T>({ required: true })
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
        grid-template-columns: repeat(var(--count), minmax(0, 36px));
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
